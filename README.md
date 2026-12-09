# Nexo Finanzas

Gestor de finanzas personales pensado para Argentina y para usar principalmente desde el celular. Versión 0.5, basada en Nexo v0.4, con código modular y diseño responsive.

## Funciones

- Cuentas bancarias, efectivo, billeteras, fondos y múltiples tarjetas de crédito.
- Categorías personalizables, ingresos, gastos y transferencias.
- Carga unificada de gastos: al seleccionar una tarjeta aparecen cuotas, intereses y primer vencimiento.
- ARS por defecto y USD seleccionable; saldos y gráficos separados por moneda.
- Edición de ingresos, gastos, transferencias, compras sin cuotas pagadas y cuenta/fecha del pago de tarjeta.
- Botón Pagar tarjeta desde Cuentas para registrar cancelación total por moneda; también se puede pagar un resumen desde Planificación.
- Pagos e ingresos recurrentes semanales, mensuales, anuales o únicos. Se confirman manualmente, incluso los cargos recurrentes en tarjetas.
- Estadísticas por fecha y cuenta, y capacidad de gasto estimada con historial o ingreso manual.
- Respaldo e importación JSON, compatible con respaldos válidos de v0.3/v0.4 (movimientos antiguos sin moneda se interpretan como ARS).
- Manifest y service worker para instalación como PWA y acceso offline tras cargar por primera vez.

## Ejecutar localmente

No necesita instalar dependencias ni realizar un build. Desde la carpeta del proyecto:

```sh
python -m http.server 8000
```

Abrir `http://localhost:8000`. En Windows también se puede usar `py -m http.server 8000` o la extensión Live Server de VS Code. No abrir directamente `index.html` con `file://`, ya que usa módulos ES.

## Publicar en GitHub Pages

1. Crear un repositorio público llamado `nexo-finanzas` en GitHub.
2. Subir **el contenido de esta carpeta**, no la carpeta contenedora. `index.html` debe quedar en la raíz.
3. En Settings > Pages > Build and deployment, elegir Deploy from a branch, rama `main` y carpeta `/ (root)`. Guardar.
4. Abrir la URL que GitHub Pages indique, normalmente `https://TU-USUARIO.github.io/nexo-finanzas/`.
5. En iPhone: abrir en Safari, compartir > Añadir a pantalla de inicio. En Android: menú de Chrome > Instalar aplicación o Añadir a pantalla de inicio, si está disponible.

## Estructura

```text
index.html               # Estructura base, navegación y diálogos
manifest.webmanifest     # Configuración PWA
sw.js                    # Caché de recursos estáticos
assets/                  # Iconos de instalación
styles/                  # Tokens, base, layout, componentes y responsive
src/
  app.js                 # Eventos y arranque
  core/
    utils.js             # Fechas, formato, redondeo y utilidades
    store.js             # Estado, persistencia y validación de respaldos
    seed.js              # Datos de ejemplo y estado vacío
    view-state.js        # Filtros y pantalla activa
  domain/
    accounts.js          # Saldos y deuda
    transactions.js      # Registro, edición y pago de tarjeta
    schedule.js          # Cuotas, vencimientos y recurrencias
    statistics.js        # Agrupación y filtros temporales
    forecast.js          # Estimación de capacidad de gasto
  ui/
    components.js        # Componentes reutilizables
    forms.js             # Formularios y guardado de movimientos
    render.js            # Renderizado y navegación
    home.js              # Inicio
    moves.js             # Movimientos
    accounts.js          # Cuentas
    plans.js             # Planificación
    settings.js          # Ajustes
 tests/                  # Pruebas de lógica financiera
```

## Pruebas

Con Node.js 22 o posterior: `npm test`. No requiere instalar paquetes. Para desplegar modificaciones, agregar nuevos recursos al listado `ASSETS` en `sw.js` y cambiar la versión de `CACHE` para invalidar la caché antigua. Las pruebas automatizadas cubren la lógica financiera y persistencia simulada, no la interfaz completa ni el uso real de Safari.

## Privacidad y límites

Los datos quedan en el almacenamiento local del navegador, sin cifrado propio, cuenta de usuario ni sincronización entre equipos. No subir respaldos JSON con datos personales al repositorio. Para pasar datos de la versión HTML anterior o de otro dispositivo, exportar el respaldo desde Ajustes e importarlo en el nuevo navegador. Hacer copias regularmente: borrar datos del navegador puede eliminarlos. El primer inicio muestra datos ficticios; usar «Empezar de cero» para comenzar.

La proyección es orientativa, depende de los datos registrados y no garantiza liquidez diaria. Los pagos de tarjeta se registran por resumen o deuda total por moneda. No ejecutan pagos bancarios reales. La cancelación total de cuotas futuras debe haber sido confirmada por el banco. Los movimientos recurrentes se confirman manualmente. Las monedas no se convierten: para pagar USD debe haber saldo USD en la cuenta de origen. La proyección de capacidad de gasto es solo en ARS. No admite pagos parciales, conversión de moneda, adjuntos ni sincronización. Las compras con pagos registrados requieren anular los pagos antes de editar el consumo. El acceso offline y la instalación PWA requieren HTTPS o localhost y están pendientes de verificación en un dispositivo real.
