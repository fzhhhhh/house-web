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

## Enlaces

El QR para elegir entre Carta y Jugar apunta a `https://house.nevu.com.ar/?mesa=TOKEN` o a `/mesa/TOKEN` en HOUSE. Los QR que apuntan directamente a NevuPay siguen abriendo allí la carta. No cambiar los impresos ni las redirecciones sin coordinarlo.
