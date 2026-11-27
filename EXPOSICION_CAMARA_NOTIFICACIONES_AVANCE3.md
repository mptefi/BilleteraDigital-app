# Al Toque · Cámara, notificaciones y recordatorios

Guía para exponer el Avance 3 en clase. Describe el flujo actual de Al Toque con Expo SDK 58 y lo relaciona con el laboratorio de notificaciones de la Semana 14.

## 1. Qué vamos a mostrar

La cámara del celular permite escanear un QR de prueba y fotografiar un comprobante. Desde la campana de Inicio, Al Toque solicita el permiso de notificaciones y muestra una bandeja de actividad. En **Recordatorios y pruebas** se programa un aviso local que llega cinco segundos después y abre el historial al tocarlo.

| Concepto | Qué se comprueba en la demo |
| --- | --- |
| Permiso | Android autoriza a Expo Go a usar la cámara o a enviar notificaciones. Cada permiso se concede por separado. |
| Bandeja de Al Toque | La app muestra actividad de **Pagos**, **Transferencias**, **Promos** y **Seguridad**. |
| Notificación local | Al Toque solicita al sistema que entregue un aviso generado en el propio celular. El aviso se ve en la bandeja de Android. |
| Navegación desde un aviso | Cuando se toca el recordatorio, Al Toque abre **Movimientos** para la cuenta correcta. Si la sesión está bloqueada, espera el PIN. |

## 2. Dónde se implementa cada parte

### Cámara y comprobantes

| Archivo | Función o componente | Qué hace |
| --- | --- | --- |
| [HomeScreen.js](src/screens/HomeScreen.js) y [AppNavigator.js](src/navigation/AppNavigator.js) | Accesos a QR y al comprobante | Abren la pantalla del escáner o la del comprobante de prueba desde Movimientos. |
| [CameraPanel.js](src/components/CameraPanel.js#L9) | `useCameraAccess()` y `CameraPanel` | Conectan `expo-camera` con el flujo de permisos. Con la autorización concedida, montan `CameraView` con la cámara trasera. |
| [QrScreen.js](src/screens/QrScreen.js#L14) | `onScan()` | Recibe el QR leído por la cámara, evita lecturas repetidas mientras se procesa y permite confirmar el resultado de la validación. |
| [qrApi.js](src/services/qrApi.js#L8) | `validateQrWithSession()` | Valida el formato y envía el QR a la API con el token de la sesión. La operación que confirma el usuario es simulada. |
| [ReceiptScreen.js](src/screens/ReceiptScreen.js#L35) | `takePicture()` y `save()` | Toma la foto, muestra una vista previa y permite repetirla o guardarla. |
| [demoReceipt.js](src/services/demoReceipt.js#L31) | `saveDemoReceipt()` y `readDemoReceipt()` | Copia la foto al almacenamiento privado de la app y guarda su referencia por cuenta para recuperarla al volver a abrir el comprobante. |

`useCameraAccess()` le pasa al hook compartido las dos funciones de `expo-camera`. La primera consulta el estado y la segunda ejecuta la solicitud nativa.

```js
return useFeaturePermission(
  Camera.getCameraPermissionsAsync,
  Camera.requestCameraPermissionsAsync
);
```

### Permisos compartidos y notificaciones

| Archivo | Función o componente | Qué hace |
| --- | --- | --- |
| [FeaturePermission.js](src/components/FeaturePermission.js#L6) y [AppModal.js](src/components/AppModal.js) | Tarjeta y modal de confirmación | El botón de la tarjeta abre el modal de Al Toque. **Permitir** ejecuta la acción de solicitud. **Ahora no** cierra el modal. |
| [useFeaturePermission.js](src/hooks/useFeaturePermission.js#L5) | `useFeaturePermission()` | Lee el permiso al entrar y al volver al primer plano. Cuando se confirma, ejecuta la solicitud si aún falta autorización y actualiza la pantalla con el estado del sistema. |
| [AuthContext.js](src/context/AuthContext.js#L92) y [usePinLock.js](src/context/usePinLock.js#L58) | `rememberPermissionScreen()` y `runNativePermission()` | Recuerdan la pantalla de origen y coordinan el diálogo nativo con el bloqueo por PIN. |
| [HomeScreen.js](src/screens/HomeScreen.js#L223) y [AppNavigator.js](src/navigation/AppNavigator.js#L74) | Campana y ruta `REMINDERS` | Abren Notificaciones desde Inicio. |
| [RemindersScreen.js](src/screens/RemindersScreen.js#L28) | `NotificationCenter` y `changePreference()` | Muestran **Recibe tus avisos** y el botón **Permitir notificaciones**. Cuando se concede el permiso, guardan la activación de avisos para esa cuenta y muestran la bandeja. |
| [reminders.js](src/services/reminders.js#L49) | `readReminderPermission()` y `requestReminderPermission()` | Consultan con `Notifications.getPermissionsAsync()` y piden autorización con `Notifications.requestPermissionsAsync()`. En Expo Go con Android 13 o superior, contrastan la concesión con `PermissionsAndroid.check()` para usar el estado del permiso de Expo Go. |
| [RemindersScreen.js](src/screens/RemindersScreen.js#L62) y [reminders.js](src/services/reminders.js#L69) | `openSettings()` y `openNotificationSettings()` | Ofrecen **Abrir Ajustes** como acción voluntaria de recuperación cuando el permiso está bloqueado o cuando una solicitud termina sin autorización y el estado admite reintento. |
| [NotificationInbox.js](src/components/NotificationInbox.js#L12) y [notificationActivity.js](src/services/notificationActivity.js) | Bandeja y categorías | Construyen y filtran la actividad. Los pagos y las transferencias QR confirmados se incorporan a la cuenta. Los ejemplos de promociones y seguridad tienen sus propias acciones de aviso. |
| [reminders.js](src/services/reminders.js#L85) y [storage.js](src/services/storage.js) | `readNotificationPreference()`, `setNotificationPreference()` y `sendActivityNotification()` | Guardan la activación por cuenta. Los avisos de actividad se envían si la cuenta los tiene activados y el permiso del sistema está concedido. |

El flujo visible de ambos permisos sigue el mismo orden.

```text
Botón de Al Toque → modal de Al Toque → Permitir
→ solicitud nativa si hace falta → Android decide si muestra su diálogo
→ Al Toque lee el resultado → cámara o bandeja
```

Android guarda por separado los permisos de cámara y de notificaciones. En Expo Go, el diálogo del sistema muestra el nombre **Expo Go** porque es la app instalada que recibe el permiso. Si el permiso ya está concedido, el flujo continúa directamente. Si Android bloqueó nuevas solicitudes, recargar JavaScript conserva ese estado. [Referencia de Expo Notifications para SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/) · [Permiso de notificaciones en Android](https://developer.android.com/develop/ui/compose/notifications/notification-permission)

**Cambios actuales del permiso de notificaciones.** Se recuperó la solicitud de `expo-notifications` del Avance 3 y se eliminó la comprobación que infería un bloqueo cuando la respuesta tardaba menos de 500 ms. En Android con Expo Go, la consulta al permiso del sistema permite conservar el reintento aunque Expo devuelva un rechazo previo. La salida a Ajustes ocurre solo cuando el usuario pulsa **Abrir Ajustes**. [Servicio de permisos](src/services/reminders.js#L49) · [Pantalla de Notificaciones](src/screens/RemindersScreen.js#L73)

### Recordatorios y pruebas

| Acción | Dónde se implementa | Resultado |
| --- | --- | --- |
| **Abrir Recordatorios y pruebas** | [`ReminderControls` en RemindersScreen.js](src/screens/RemindersScreen.js#L152) | Despliega las acciones dentro de Notificaciones. |
| **Probar en 5 segundos** | [`scheduleReminder(uid, 5)`](src/screens/RemindersScreen.js#L217) | Programa un aviso local con el título **Revisa tus movimientos**. |
| **Programar para dentro de 24 horas** | [`scheduleReminder(uid, 86400)`](src/screens/RemindersScreen.js#L216) | Programa un recordatorio para que el usuario vuelva a revisar sus movimientos al día siguiente. |
| **Consultar, reemplazar o cancelar** | [`findReminder()`, `replaceReminder()` y `cancelReminder()` en reminders.js](src/services/reminders.js#L123) | Guarda el identificador por cuenta en el dispositivo. Una nueva programación reemplaza la anterior de esa cuenta. |
| **Recibir un aviso con la app abierta** | [`setNotificationHandler()` en reminders.js](src/services/reminders.js#L24) y el listener en [`ReminderControls`](src/screens/RemindersScreen.js#L152) | Configura el aviso del sistema y actualiza el mensaje de recepción dentro de la pantalla para los recordatorios de esa cuenta. |
| **Tocar el aviso** | [useReminderNavigation.js](src/hooks/useReminderNavigation.js#L5) | Lee `data.route` y `data.uid` del aviso. Si el destino es `movements`, abre el historial tras el PIN si corresponde. También contempla las respuestas que llegan al abrir la app. |
| **Obtener Expo Push Token** | [`getDemoPushToken()` en reminders.js](src/services/reminders.js#L166) | Corresponde a la prueba de push remota y requiere un development build configurado. Para esta exposición en Expo Go basta con el aviso local. |

Ambos botones de programación usan `Notifications.scheduleNotificationAsync()` con un disparador `TIME_INTERVAL`. El tiempo cambia según el botón. El aviso lleva la ruta `movements` y el identificador de cuenta `uid`. El development build de Android usa el canal `movements`, mientras que Expo Go usa su canal de respaldo. [Código de programación](src/services/reminders.js#L144)

## 3. Preparación antes de exponer

1. En la laptop, desde la carpeta del proyecto, ejecuten:

   ```powershell
   npm start -- --go
   ```

2. Abran el QR de Metro con Expo Go compatible con SDK 58. Usen una cuenta de prueba y comprueben que conocen su PIN. Si usan el QR de la consola desde un celular físico, verifiquen de antemano que la laptop y el teléfono puedan comunicarse por la misma red. [Preparación de la demo](README.md#qr-para-exposición)
3. Tengan abierto en la laptop o impreso el [QR de pago válido](assets/apf3/qr-valido.png). Pueden preparar también el [QR inválido](assets/apf3/qr-invalido.png) para enseñar la validación.
4. Si quieren mostrar **el diálogo nativo de notificaciones**, elijan un Android 13 o superior donde ese permiso esté pendiente para Expo Go. Si ya está concedido, muestren la activación de Al Toque y continúen con el aviso de cinco segundos. **Desactivar avisos de Al Toque** permite repetir la activación dentro de la app y conserva el permiso de Android.
5. Si Android dejó de mostrar el diálogo, preparen el dispositivo antes de clase o usen otro teléfono con el permiso pendiente. Si ese dispositivo ya tiene avisos concedidos, la entrega local sigue siendo demostrable.

## 4. Guion de exposición para el grupo

Duración aproximada de cinco a seis minutos. Si son dos personas, la primera puede explicar la cámara y ambas solicitudes, y la segunda puede hacer la prueba del recordatorio y el cierre.

| Tiempo | Quién | Qué muestra en el celular | Qué puede decir |
| --- | --- | --- | --- |
| 0:00–0:30 | Persona 1 | Abre Al Toque, inicia sesión y desbloquea con el PIN. | «Vamos a demostrar dos permisos del sistema y una notificación local. Usamos Expo Go para ejecutar el proyecto en el celular». |
| 0:30–1:45 | Persona 1 | Toca **QR → Permitir cámara → Permitir**. Si Android lo pide, elige **Mientras la app está en uso**. Escanea el QR válido y muestra el resumen. Si tienen tiempo, enseñen primero el error del QR inválido. | «El modal de Al Toque explica por qué pedimos acceso. Android muestra su propia ventana y, al concederlo, `CameraView` queda disponible. El QR se valida antes de que confirmemos una operación simulada». |
| 1:45–2:35 | Persona 1 | Abre **Movimientos → Comprobante de prueba → Abrir cámara** o **Reemplazar foto**. Toca **Tomar foto → Guardar comprobante**. | «El comprobante reutiliza el permiso de cámara. Tomamos la foto, vemos la vista previa y la app guarda el archivo localmente para esta cuenta». |
| 2:35–3:40 | Persona 2 | Regresa a Inicio y toca **campanita → Permitir notificaciones → Permitir**. Acepta el diálogo del sistema si aparece. Muestra la bandeja y sus filtros. | «El botón llama a `requestPermissionsAsync()` cuando falta el permiso. En Expo Go, Android muestra ese nombre porque le está dando permiso a la app que lo ejecuta. Al aceptar, Al Toque activa los avisos para nuestra cuenta». |
| 3:40–4:45 | Persona 3 | En **Recordatorios y pruebas**, toca **Probar en 5 segundos**. Muestra el banner o baja la bandeja del sistema. Toca **Revisa tus movimientos**. Si aparece el PIN, desbloquea y enseña el historial. | «El permiso y la entrega son dos pasos. Con esta prueba programamos la entrega local en cinco segundos. El aviso incluye un destino y la cuenta a la que pertenece, por eso podemos abrir el historial al tocarlo». |
| 4:45–5:30 | Persona 3 | Si hay tiempo, vuelve a Notificaciones, programa el aviso de 24 horas y muestra **Cancelar recordatorio**. | «Cinco segundos es el intervalo de demostración. En el uso normal, el recordatorio se programa para el día siguiente y se puede cancelar desde la misma pantalla». |

### Respuestas rápidas para el docente

- **¿Por qué se muestran dos ventanas?** El modal de Al Toque explica la acción. El diálogo nativo, cuando corresponde, es donde el usuario concede el permiso del sistema.
- **¿Por qué enseñar el aviso de cinco segundos?** Permite verificar en clase la programación, la recepción real y la apertura del historial al tocar el aviso.
- **¿Qué pasa si en el celular ya está concedido?** El flujo consume la autorización existente y abre la cámara o la bandeja. Se puede demostrar el resultado igualmente.
- **¿Dónde se guarda cada cosa?** El sistema guarda el permiso de Expo Go. Al Toque guarda la activación de avisos y el identificador del recordatorio por cuenta. En la cámara, la foto se guarda en el espacio privado de la app.
- **¿El aviso de cinco segundos es push?** Es local y no usa un token push. El envío remoto requiere configuración adicional y, en Android, un development build.
- **¿Qué se probó en el código?** [Las pruebas del Avance 3](tests/apf3.test.cjs) cubren los permisos, la validación QR, el comprobante, la programación y cancelación de recordatorios y el destino del aviso después del PIN. Se ejecutan con `npm test`.

Material de apoyo al mostrar el código en clase. [Documentación general del Avance 3](DOCUMENTACION_AVANCE3.md) · [README del proyecto](README.md)
