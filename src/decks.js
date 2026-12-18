export const decks = [
  {
    id: 'arrancar',
    name: 'Para arrancar',
    hint: 'Anécdotas, imitaciones y primeras impresiones',
    cards: [
      '¿Quién de esta mesa se haría amigo de todo el mundo en una fila?',
      'Vendé como un lujo el objeto más común que tengas a mano.',
      'Si esta noche fuera una película, ¿cómo se llamaría?',
      'Imitá el sonido de tu alarma. ¿A quién más le dio bronca?',
      '¿Qué canción te sabés entera aunque nunca la pondrías en público?',
      'Elegí a alguien para que te haga una pregunta.',
      '¿Cuál fue el plan de cinco minutos que terminó en una aventura?',
      'Inventá un nombre de banda para esta mesa y presentá a sus integrantes.',
      '¿Qué comida defenderías aunque el resto de la mesa la odie?',
      'Contá dos cosas reales y una inventada sobre vos. Que adivinen la mentira.',
      '¿Quién llegaría tarde a su propia fiesta? Dale treinta segundos para defenderse.',
      'Describí tu trabajo o estudio como si fuera una misión secreta.',
      '¿Qué apodo tenías de chico y quién te lo puso?',
      'Hacé la mímica de una película hasta que alguien la saque.',
      'Si mañana abrieran un local juntos, ¿qué venderían y quién se quedaría dormido?',
      '¿Cuál es la compra más rara que hiciste de madrugada?',
      'Contá tu día en tres palabras. La mesa inventa el resto.',
      '¿A quién le confiarías la música de un viaje de ocho horas?',
      'Inventá una excusa para irte de una fiesta usando la palabra «pingüino».',
      '¿Qué primera impresión tuya suele cambiar cuando te conocen mejor?',
    ],
  },
  {
    id: 'picante',
    name: 'Picante',
    hint: 'Citas, chamuyos y señales confusas',
    cards: [
      'Contá tu peor chamuyo.',
      '¿Quién de esta mesa sería el peor ex?',
      '¿Qué detalle mínimo hace que alguien te guste de golpe?',
      'Improvisá un mensaje para invitar a salir a alguien usando solo títulos de canciones.',
      '¿Cuál fue la indirecta más obvia que entendiste demasiado tarde?',
      '¿Qué canción te delata cuando estás enganchado?',
      'Contá una cita que parecía un desastre y terminó bien.',
      '¿Qué frase de una app de citas te hace cerrar la app?',
      'Decí «te extraño» como si estuvieras relatando un gol.',
      '¿Qué te daría más nervios, el primer beso o conocer al grupo de amigos?',
      'Inventá una bio de citas para tu versión de los domingos.',
      '¿Qué gesto confundiste con onda y era pura amabilidad?',
      '¿Quién de la mesa mandaría un mensaje jugado y apagaría el celular?',
      'Dale a la mesa tres pistas sobre tu amor platónico famoso.',
      '¿Qué plan barato te parece una primera cita perfecta?',
      'Actuá cómo disimulás cuando entra alguien que te gusta.',
      '¿Qué emoji te hace pensar «acá está pasando algo»?',
      '¿Qué gusto musical le perdonarías a alguien solo porque te encanta?',
      'Inventá una declaración de amor para el último objeto que compraste.',
      '¿Volverías a salir con alguien que te dejó en visto un mes? ¿Qué tendría que decirte?',
    ],
  },
  {
    id: 'sin-filtro',
    name: 'Sin filtro',
    hint: 'Confesiones y preguntas al hueso',
    cards: [
      '¿Qué consejo repetís siempre y nunca aplicás?',
      'Confesá una excusa que usaste para bajarte de un plan de este grupo.',
      '¿Qué cosa fingiste entender durante demasiado tiempo?',
      'Si pudieras borrar un mensaje que ya leyeron, ¿qué decía? Vale parafrasear.',
      '¿Qué defecto tuyo te molesta muchísimo en los demás?',
      'Contá la vez que te hiciste el interesante y te salió al revés.',
      '¿Qué opinión te guardás cada vez que el grupo elige dónde comer?',
      'Pedile a la mesa que adivine tu placer culposo. Después revelalo.',
      '¿Qué mentira chiquita se te fue de las manos?',
      '¿Por qué tontería te pusiste celoso alguna vez?',
      'Hacé una disculpa pública por tu peor costumbre en el chat del grupo.',
      '¿Qué promesa de Año Nuevo te duró menos de un día?',
      '¿Qué harías mañana si te dejara de importar el qué dirán?',
      'Contá una discusión que seguiste aun sabiendo que no tenías razón.',
      '¿Qué señal de alerta ignoraste porque la historia venía buena?',
      '¿Cuál fue tu momento más incómodo con el micrófono abierto?',
      'Describí tu última obsesión como si fuera una noticia de último momento.',
      '¿Qué te cuesta más decir, «me equivoqué» o «me importás»?',
      'Si tu historial de búsquedas tuviera un título, ¿cuál sería?',
      'Decí algo lindo que pensás de alguien de esta mesa y nunca le dijiste.',
    ],
  },
]

export function shuffle(size, previous) {
  const order = Array.from({ length: size }, (_, index) => index)
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  if (order[0] === previous) [order[0], order[1]] = [order[1], order[0]]
  return { order, index: 0 }
}
