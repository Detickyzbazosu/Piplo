import { exercise } from '../shared/model.ts'
// Each checkpoint combines earlier material with a new communicative purpose.
const prompts = [
  [
    'dialogue',
    '— Buenas tardes. ¿Cómo te llamas?\n— ___',
    'Me llamo Elena.',
    'De nada.',
    'Hasta mañana.',
    'Reply with a name. Me llamo means “my name is.”',
  ],
  [
    'read',
    '“Soy de Quito. Vivo en Madrid y hablo inglés y español.” Where does this person live now?',
    'Madrid',
    'Quito',
    'London',
    'Soy de identifies a place of origin. Vivo en tells you where someone lives.',
  ],
  [
    'correct',
    'Choose the correction for “Mis hermano es alto.”',
    'Mi hermano es alto.',
    'Mi hermano es alta.',
    'Mis hermano son altos.',
    'One brother takes mi, es and the masculine ending in alto.',
  ],
  [
    'dialogue',
    'You want coffee without sugar. The server asks “¿Con azúcar?”',
    'Sin azúcar, por favor.',
    'Con azúcar, por favor.',
    'La cuenta, por favor.',
    'Sin leaves out an ingredient. Con adds it.',
  ],
  [
    'read',
    '“Camisa roja, diez euros. Vestido azul, veinte euros.” Which costs less?',
    'La camisa',
    'El vestido',
    'Cuestan lo mismo',
    'Diez is ten. Veinte is twenty. The shirt costs less.',
  ],
  [
    'correct',
    'Correct the time in “Son la una.”',
    'Es la una.',
    'Es las una.',
    'Son las una.',
    'Use singular es la with one o’clock.',
  ],
  [
    'read',
    '“Sigue recto hasta la plaza. Después gira a la izquierda.” What should you do at the square?',
    'Turn left',
    'Turn right',
    'Keep going straight',
    'Después means after that. The second direction is the turn.',
  ],
  [
    'dialogue',
    'Your teacher speaks too fast. How do you ask for a slower explanation?',
    '¿Puedes hablar más despacio?',
    '¿Dónde está la mesa?',
    '¿Qué estudias?',
    'Más despacio asks for a slower pace.',
  ],
  [
    'correct',
    'Correct “Me gusta los libros.”',
    'Me gustan los libros.',
    'Me gusto los libros.',
    'Me gusta libros.',
    'Los libros is plural. Use gustan with this plural subject.',
  ],
  [
    'read',
    '“Llegué ayer. Tengo una reserva para dos noches.” When did the guest arrive?',
    'Yesterday',
    'Two nights ago',
    'Today',
    'Ayer means yesterday. Dos noches is the length of the reservation.',
  ],
  [
    'dialogue',
    'A friend says “Tengo sed.” Which offer makes sense?',
    '¿Quieres agua?',
    '¿Quieres un libro?',
    '¿Quieres una camisa?',
    'Sed is thirst. Offer water with ¿Quieres agua?',
  ],
  [
    'read',
    '“El lunes fui al museo. Hoy trabajo. Mañana voy a salir con Ana.” Which activity is planned?',
    'Going out with Ana',
    'Visiting the museum',
    'Working at home',
    'Mañana points forward. Voy a salir expresses a plan.',
  ],
]
export const applied = prompts.map(([kind, prompt, answer, a, b, explain]) =>
  exercise.parse({
    kind,
    prompt,
    target: answer,
    options: [answer, a, b],
    accept: [answer],
    explain,
  }),
)
export const visuals = [
  [
    'esu3l3',
    'door',
    'La puerta',
    'La cocina',
    'La mesa',
    'The door is la puerta.',
  ],
  [
    'esu4l1',
    'coffee',
    'Un café',
    'El agua',
    'El pan',
    'A cup of coffee is un café.',
  ],
  [
    'esu4l2',
    'apple',
    'Una manzana',
    'Un bocadillo',
    'Una sopa',
    'Manzana takes the feminine article una.',
  ],
  [
    'esu7l3',
    'train',
    'El tren',
    'El autobús',
    'La parada',
    'A train is el tren. Voy en tren means I go by train.',
  ],
  [
    'esu8l2',
    'book',
    'Un libro',
    'Una pregunta',
    'La contraseña',
    'Un libro is a book.',
  ],
  [
    'esu10l1',
    'key',
    'La llave',
    'La habitación',
    'La estación',
    'A room key is la llave de la habitación.',
  ],
]
export function workshop(id: string) {
  const row = visuals.find((v) => v[0] === id)
  if (!row) return
  const [, target, answer, a, b, explain] = row
  return exercise.parse({
    kind: 'image',
    target,
    prompt: 'Which phrase matches the picture?',
    options: [a, b, answer],
    accept: [answer],
    explain,
  })
}
