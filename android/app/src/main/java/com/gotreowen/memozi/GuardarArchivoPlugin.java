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
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Pedido n.º 34 y ADR-0033: «Guardar como» de Android (Storage Access Framework). El usuario elige
 * la carpeta y el nombre; el respaldo queda donde «Importar» lo encuentra. No pide permisos de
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
}
