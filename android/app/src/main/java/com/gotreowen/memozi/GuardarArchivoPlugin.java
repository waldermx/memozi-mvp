package com.gotreowen.memozi;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import android.database.Cursor;
import android.provider.OpenableColumns;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Pedido n.º 34 y ADR-0033: «Guardar como» y «Abrir» de Android (Storage Access Framework). El usuario
 * elige la carpeta y el nombre; el respaldo queda donde «Importar» lo encuentra. Abrir lee el archivo
 * aquí porque el WebView entregaba con tamaño 0 algunos archivos de Descargas. No pide permisos de
 * almacenamiento: el sistema da acceso solo al archivo elegido.
 */
@CapacitorPlugin(name = "GuardarArchivo")
public class GuardarArchivoPlugin extends Plugin {

    @PluginMethod
    public void guardarComo(PluginCall call) {
        String nombre = call.getString("nombre");
        String contenido = call.getString("contenido");
        if (nombre == null || contenido == null) {
            call.reject("Faltan el nombre o el contenido");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(call.getString("tipo", "application/json"));
        intent.putExtra(Intent.EXTRA_TITLE, nombre);
        startActivityForResult(call, intent, "alElegir");
    }

    @ActivityCallback
    private void alElegir(PluginCall call, ActivityResult resultado) {
        if (call == null) {
            return;
        }
        Intent datos = resultado.getData();
        Uri destino = datos == null ? null : datos.getData();
        if (resultado.getResultCode() != Activity.RESULT_OK || destino == null) {
            JSObject cancelado = new JSObject();
            cancelado.put("guardado", false);
            call.resolve(cancelado);
            return;
        }
        String contenido = call.getString("contenido", "");
        try (OutputStream salida = getContext().getContentResolver().openOutputStream(destino, "wt")) {
            if (salida == null) {
                throw new java.io.IOException("No se pudo abrir el archivo elegido");
            }
            salida.write(contenido.getBytes(StandardCharsets.UTF_8));
        } catch (Exception error) {
            call.reject(error.getMessage() == null ? "No se pudo guardar" : error.getMessage(), error);
            return;
        }
        JSObject guardado = new JSObject();
        guardado.put("guardado", true);
        call.resolve(guardado);
    }

    /** Tope de lectura: un respaldo pesa decenas de KB; más que esto no es un respaldo de MemoZi. */
    private static final int MAXIMO_BYTES = 50 * 1024 * 1024;

    @PluginMethod
    public void abrir(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("*/*");
        // Drive y otros proveedores a veces marcan el JSON como texto o como binario genérico.
        intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[] { "application/json", "text/plain", "application/octet-stream" });
        startActivityForResult(call, intent, "alAbrir");
    }

    @ActivityCallback
    private void alAbrir(PluginCall call, ActivityResult resultado) {
        if (call == null) {
            return;
        }
        Intent datos = resultado.getData();
        Uri origen = datos == null ? null : datos.getData();
        if (resultado.getResultCode() != Activity.RESULT_OK || origen == null) {
            JSObject cancelado = new JSObject();
            cancelado.put("abierto", false);
            call.resolve(cancelado);
            return;
        }
        try (InputStream entrada = getContext().getContentResolver().openInputStream(origen)) {
            if (entrada == null) {
                throw new java.io.IOException("No se pudo abrir el archivo elegido");
            }
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] bloque = new byte[8192];
            int leidos;
            while ((leidos = entrada.read(bloque)) != -1) {
                if (bytes.size() + leidos > MAXIMO_BYTES) {
                    throw new java.io.IOException("El archivo es demasiado grande");
                }
                bytes.write(bloque, 0, leidos);
            }
            JSObject abierto = new JSObject();
            abierto.put("abierto", true);
            abierto.put("nombre", nombreDe(origen));
            abierto.put("contenido", bytes.toString(StandardCharsets.UTF_8.name()));
            call.resolve(abierto);
        } catch (Exception error) {
            call.reject(error.getMessage() == null ? "No se pudo leer" : error.getMessage(), error);
        }
    }

    private String nombreDe(Uri uri) {
        try (Cursor cursor = getContext().getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                String nombre = cursor.getString(0);
                return nombre == null ? "" : nombre;
            }
        } catch (Exception ignorado) {
            // El nombre es solo informativo.
        }
        return "";
    }
}
