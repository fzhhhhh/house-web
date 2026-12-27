# HOUSE · Rompé el hielo · v1

Implementar en NevuPay con Socket.IO 4, namespace `/house-game`, path estándar `/socket.io`. HOUSE configura el origen del **backend** en `VITE_HOUSE_GAME_ORIGIN`. Habilitar los orígenes web de HOUSE en CORS y en la validación de origen del socket. Mantener aislados los sockets de pedidos.

## Eventos

En cada conexión, incluida una reconexión, HOUSE emite `game:join` con `{ tableToken, name, resumeToken? }`. El código de mesa es el mismo del QR de NevuPay, de 64 caracteres hexadecimales. Validar mesa activa del bar HOUSE y excluir retiro en barra. Nombre de 1 a 24 caracteres sin espacios exteriores. El primer ingreso crea la sala en espera. Permitir entrar durante una ronda.

Responder al callback de join con `{ ok: true, playerId, resumeToken, state }`. El servidor emite un secreto aleatorio de reingreso ligado a sala y jugador. Al reconectar con ese secreto, recuperar la identidad sin duplicarla. Si expiró, responder `INVALID_SESSION`. Nunca incluir secretos ni códigos QR en eventos públicos o logs.

Emitir `game:state` a la sala con el estado completo en cada cambio. Ejemplo de partida en curso

```json
{
  "roomId": "opaque-room-id",
  "revision": 4,
  "tableName": "Mesa 7",
  "phase": "playing",
  "hostId": "p1",
  "players": [{"id":"p1","name":"Luz","online":true},{"id":"p2","name":"Fran","online":true}],
  "mode": "arrancar",
  "turnId": "p1",
  "cardIndex": 0,
  "cardNumber": 1
}
```

IDs de tipo string. La revisión es un entero creciente por sala, incluso al reiniciar. Fases `lobby`, `playing`, `finished`. En espera y al terminar, turnId y cardIndex son null. cardNumber empieza en 1, termina en 20. cardIndex es el índice 0–19 dentro del modo en src/decks.js. Solo se envía el índice actual. Modos `arrancar`, `picante`, `sin-filtro`, 20 cartas cada uno. Los textos se quedan en HOUSE.

HOUSE emite `game:action` con `{ roomId, revision, type, mode? }`. Validar identidad del socket, pertenencia, fase, revisión y permisos de manera atómica. Responder `{ ok: true, state }` y emitir el mismo estado a toda la sala.

- `start` requiere mode, anfitrión, fase lobby o finished y al menos dos jugadores conectados. Mezclar en servidor sin repetición y asignar primer turno.
- `next` y `pass` solo durante playing y por quien tiene el turno. Ambos avanzan una carta y rotan al siguiente conectado sin penalización. Tras la última pasar a finished. Con un solo conectado pausar hasta que haya dos.
- `game:leave` es un evento separado sin payload, con callback `{ ok: true }`. Eliminar al jugador y revocar su secreto. Reasignar anfitrión y turno si corresponde.

En errores de join, action o leave responder `{ ok: false, code, state? }`. Códigos `INVALID_TABLE`, `INVALID_SESSION`, `INVALID_NAME`, `ROOM_FULL`, `STALE`, `NOT_HOST`, `NOT_TURN`, `NEED_PLAYERS`, `RATE_LIMIT`, `ROOM_CLOSED`. En STALE devolver estado vigente solo a miembros. Si la sala cierra emitir `game:closed` y sacar a los sockets.

## Operación

Separar por bar y mesa usando IDs validados en servidor. Una sala por mesa activa. Marcar desconectados, saltar turnos ausentes y reasignar anfitrión para no bloquear al grupo. Dar margen de reconexión al cambiar de app o abrir la carta. Limpiar salas vacías tras un plazo breve y al cerrar la mesa o jornada. Limitar ingresos y acciones. Probar aislamiento de dos mesas, 20 mesas concurrentes, doble avance, reconexión y salida del anfitrión. Entregar origen HTTPS y pasos de prueba. No cambiar pagos ni pedidos.

## Ampliación de los mazos · pendiente en NevuPay

HOUSE mantiene la compatibilidad con las rondas v1 sin `cardCount`. En ellas, el frontend reparte cinco turnos por nivel y elige la carta de cada posición según roomId, modo y cardIndex.

Para las nuevas rondas, agregar `cardCount` al estado público de Socket.IO y enviar el índice real de la carta en `cardIndex`. En cada start, mezclar por separado los cuatro grupos de índices de ese modo y concatenarlos en orden. Los índices son de base cero y corresponden a `stages` en `house-web/src/decks.js`. Mantener las listas en el servidor, sin aceptar mazos del cliente ni depender del repositorio de HOUSE en ejecución.

| Modo | Nivel 1 | Nivel 2 | Nivel 3 | Nivel 4 | Total |
| --- | --- | --- | --- | --- | --- |
| arrancar | 0,2,8,14,17 | 1,4,7,10,11,16 | 3,6,12,13,15,18 | 5,9,19,20,21 | 22 |
| picante | 2,5,7,10,13,14,16,17 | 0,3,4,6,8,11,15,18 | 1,9,12,19,24,27,31,32 | 20,21,22,23,25,26,28,29,30 | 33 |
| sin-filtro | 0,2,6,10,11,15,16,19 | 1,4,5,7,8,12,13,29 | 3,9,14,17,18,30,31,32 | 20,21,22,23,24,25,26,27,28 | 33 |

Usar el largo del mazo persistido para terminar la ronda y definir cardCount. Las partidas previas de 20 cartas deben terminar sin cardCount y sin cambiar de orden. Tanto pass como next avanzan exactamente un turno, sin penalización. Actualizar pruebas de 20 a 22/33/33, incluyendo reconexiones y orden de los niveles. Desplegar HOUSE antes de activar las rondas extendidas y recargar los dispositivos con el cliente anterior.

## Reacciones y estadísticas · contrato de HOUSE para NevuPay

Implementar en bar-backend y en Administración de bar-frontend. Mantener separados juego, pedidos y pagos. El cliente de HOUSE ya utiliza estos eventos. Consultar src/feedback.js, src/tableSession.js y src/decks.js. Para el catálogo del panel tomar una instantánea versionada de los textos y niveles desde decks.js al implementar, sin depender de house-web en producción.

### Identificación de cartas

- Juego Rompé el hielo. La clave estadística es la combinación de `deckVersion` (actualmente `house-88-v1`), `mode` y `cardIndex` (base cero en cards del modo). El nivel 1 a 4 se obtiene de stages. No mezclar índices de modos o versiones diferentes.
- `cardNumber` indica la posición desde 1 en esa ronda. Una nueva mezcla crea otro `roundId`, aunque se mantenga la sala. Valores de reacción permitidos: `"like"`, `"dislike"` y `null` para retirar el voto. Se reemplaza el valor, nunca se suman los toques.

### Multijugador

1. Generar y persistir `roundId` al iniciar cada ronda. Devolverlo como string en todos los estados públicos, incluyendo callbacks y reconexiones. Mantenerlo durante cambios de turno y de presencia. En el callback privado de `game:join` agregar `myReaction` al mismo nivel que playerId, con la reacción vigente del jugador para la carta actual o null.
2. Escuchar en `/house-game` el evento `game:reaction` con el siguiente formato de ejemplo.

```json
{"roomId":"sala","roundId":"ronda","deckVersion":"house-88-v1","mode":"picante","cardIndex":0,"cardNumber":1,"value":"like"}
```

3. Confirmar al emisor en menos de 5 s mediante callback `{ok:true}` tras guardar o `{ok:false,code}` si falla. Validar pertenencia por socket, mesa y bar activos, ronda, versión, modo, posición e índice real. Admitir a cualquier participante conectado, independientemente del turno. Una clave única por bar, ronda, posición y jugador de esa ronda. Actualización atómica, idempotente y privada. No cambiar revisión, turno ni anfitrión. Evitar que una reacción tardía afecte a la carta siguiente.
4. Registrar desde el servidor una aparición por carta servida en start y avance válido, una decisión por posición (pass o next) y las rondas iniciadas, finalizadas y cerradas sin terminar. No contar reconexiones ni broadcasts como apariciones. Mantener las estadísticas al limpiar la sala. En partidas de 20 sin cardCount, el índice que se muestra lo determina tableCard de src/decks.js. Replicar ese cálculo para esa versión o habilitar métricas solo en rondas extendidas. Nunca atribuir una reacción al índice aleatorio de la versión anterior.

### Un solo celular

Implementar `POST /api/house-game/solo-events` en el mismo origen de VITE_HOUSE_GAME_ORIGIN. JSON sin cookies. Permitir OPTIONS y POST desde los orígenes autorizados de HOUSE. Responder JSON `{ok:true}` o `{ok:false,code}`.

```json
{"roundId":"b2af8f59-bfb3-44f5-b544-d2f985882306","deckVersion":"house-88-v1","mode":"arrancar","cardIndex":2,"cardNumber":1,"type":"reaction","value":"like"}
```

- type puede ser `shown`, `pass`, `next` o `reaction`. Solo reaction incluye value. roundId es un UUID del navegador o 32 caracteres hexadecimales aleatorios. Se conserva al retomar y cambia al volver a mezclar.
- Asignar HOUSE en servidor. Sin mesa, QR, jugador, datos del dispositivo o nombre. Una sola reacción vigente por ronda y posición. Deduplicar shown al recargar. Aceptar eventos fuera de orden, validar rangos y consistencia y limitar frecuencia. El envío es de mejor esfuerzo, sin cola offline. Mostrar estas métricas separadas de las verificadas por Socket.IO. Una ronda local representa un dispositivo compartido, se desconoce cuántas personas juegan.

### Panel de administración

- Administración → Juegos → Estadísticas. Autorización por rol y bar en servidor. Filtros por fecha o jornada en hora de Argentina, modalidad, modo, intensidad y mesa si corresponde.
- Ranking con texto, apariciones, positivos, negativos, total de votos, porcentaje positivo entre votos emitidos y porcentaje de pases entre decisiones. Sin datos, mostrar un guion. Mostrar tamaño de muestra y permitir un mínimo de votos. Una aparición multijugador puede tener varios votos. Pasar es independiente de votar.
- Totales por noche, modos, horarios, rondas iniciadas, terminadas, abandonadas y su última posición, duración y participación por mesa. Distinguir activas de abandonadas, documentar criterio de inactividad y no contar jugadores únicos entre rondas sin evidencia.
- Mostrar solo agregados. No guardar en analíticas nombres, respuestas personales, enlaces, tokens, direcciones IP ni identificadores permanentes. Usar claves efímeras por ronda para deduplicar, con limpieza y retención documentadas. No exponer votos individuales ni afectar el juego si fallan las métricas.
- Probar cambio y retiro, reintentos, votos de varios participantes, reconexión, misma sala con nueva ronda, eventos tardíos, desconexión, acceso entre bares y conteos de porcentajes. Entregar migración nueva, pasos de despliegue y pruebas. Coordinar el despliegue de rondas extendidas con HOUSE.

## Enlaces

El QR para elegir entre Carta y Jugar apunta a `https://house.nevu.com.ar/?mesa=TOKEN` o a `/mesa/TOKEN` en HOUSE. Los QR que apuntan directamente a NevuPay siguen abriendo allí la carta. No cambiar los impresos ni las redirecciones sin coordinarlo.
