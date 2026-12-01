package com.gotreowen.memozi;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Pedido n.º 34: plugin propio, sin dependencias, para «Guardar como» (ADR-0033).
        registerPlugin(GuardarArchivoPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
