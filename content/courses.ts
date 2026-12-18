import { lessonSchema } from '../shared/model.ts'
export const languages = [
  ['en', 'English', 'en-US', 'GB'],
  ['es', 'Spanish', 'es-ES', 'ES'],
  ['fr', 'French', 'fr-FR', 'FR'],
  ['de', 'German', 'de-DE', 'DE'],
  ['it', 'Italian', 'it-IT', 'IT'],
  ['pt', 'Portuguese', 'pt-PT', 'PT'],
  ['sk', 'Slovak', 'sk-SK', 'SK'],
  ['cs', 'Czech', 'cs-CZ', 'CZ'],
  ['pl', 'Polish', 'pl-PL', 'PL'],
  ['nl', 'Dutch', 'nl-NL', 'NL'],
  ['sv', 'Swedish', 'sv-SE', 'SE'],
  ['no', 'Norwegian', 'nb-NO', 'NO'],
  ['ja', 'Japanese', 'ja-JP', 'JP'],
  ['ko', 'Korean', 'ko-KR', 'KR'],
  ['zh', 'Mandarin Chinese', 'zh-CN', 'CN'],
  ['ar', 'Arabic', 'ar-EG', 'EG'],
  ['uk', 'Ukrainian', 'uk-UA', 'UA'],
  ['el', 'Greek', 'el-GR', 'GR'],
  ['tr', 'Turkish', 'tr-TR', 'TR'],
  ['fi', 'Finnish', 'fi-FI', 'FI'],
  ['ru', 'Russian', 'ru-RU', 'RU'],
]
const es = `First steps|— ¡Hola! ¿Cómo te llamas? — Me llamo Ana. ¿Y tú?
Greetings & goodbyes|In Spanish, the h in hola is silent. Buenas noches works both on arrival and when saying good night.|Hola=Hello;Hi|Buenos días=Good morning|Hasta luego=See you later;See you|Buenas noches=Good night;Good evening
Introducing yourself|Me llamo literally means I call myself. Use te llamas to ask a friend’s name.|¿Cómo te llamas?=What is your name;What's your name|Me llamo Ana=My name is Ana;I'm Ana|Mucho gusto=Nice to meet you|¿Y tú?=And you
Being polite|Gracias needs no subject. Say de nada in response to thanks, and perdón to get someone's attention.|Gracias=Thank you;Thanks|De nada=You're welcome;You are welcome|Por favor=Please|Perdón=Excuse me;Sorry
Meet someone at the station|Combine a time of day with your introduction. In Spain, buenos días is often used until lunchtime.|Buenos días, me llamo Leo=Good morning, my name is Leo|Hola, ¿cómo te llamas?=Hi, what's your name|Mucho gusto, Ana=Nice to meet you, Ana|Hasta luego, Leo=See you later, Leo

About you|— ¿De dónde eres? — Soy de Lima, pero vivo en Madrid.
Where you are from|Ser describes origin. Combine soy with de and the place, without an article for most cities.|Soy de Lima=I am from Lima;I'm from Lima|¿De dónde eres?=Where are you from|Vivo en Madrid=I live in Madrid|Soy de aquí=I am from here
Languages|The verb ending often tells you who speaks. Hablo means I speak. Hablas means you speak.|Hablo inglés=I speak English|¿Hablas español?=Do you speak Spanish|Un poco=A little|No entiendo=I don't understand;I do not understand
How you feel|Estar expresses a current state. Estoy and estás change with the speaker.|¿Cómo estás?=How are you|Estoy bien=I am well;I'm fine|Muy bien, gracias=Very well, thank you|Estoy en casa=I am at home
Make a new friend|Pero contrasts two ideas. Ask a follow-up with y tú.|Soy de Lima, ¿y tú?=I'm from Lima, and you|Hablo un poco de español=I speak a little Spanish|Vivo aquí=I live here|Estoy bien, gracias=I'm fine, thanks

Family & home|— ¿Hay una mesa en la cocina? — Sí, al lado de la ventana.
Family members|Mi becomes mis before a plural noun. The possessive agrees in number with what follows.|Mi madre=My mother;My mom|Mi hermano=My brother|Mis padres=My parents|Mi hermana=My sister
Describing people|Descriptive adjectives often follow the noun. Alta agrees with a feminine singular noun.|Mi hermana es alta=My sister is tall|Es muy amable=He is very kind;She is very kind|Mi padre es alto=My father is tall|Son jóvenes=They are young
Around the house|Use hay to introduce something that exists, even if there is more than one.|La cocina=The kitchen|Hay una mesa=There is a table|Dos ventanas=Two windows|La puerta=The door
Give a house tour|Use está for the location of something specific. Hay instead introduces a new item.|Mi madre está en casa=My mother is at home|Hay dos mesas=There are two tables|La mesa está en la cocina=The table is in the kitchen|Mis padres son amables=My parents are kind

At the café|— ¿Qué quieres tomar? — Un café con leche, por favor.
Something to drink|The article is part of the word to remember. Agua is feminine but takes el in the singular because it begins with stressed a.|El agua=The water|Un café=A coffee|Con leche=With milk|Sin azúcar=Without sugar
A bite to eat|Quiero comes from querer. In cafés, adding por favor softens a direct order.|El pan=The bread|Una manzana=An apple|Quiero una sopa=I want a soup|Un bocadillo=A sandwich
Paying the bill|In Spain, la cuenta is the bill. A short noun phrase and por favor can be a complete request.|La cuenta=The bill;The check|¿Cuánto es?=How much is it|Pago con tarjeta=I pay by card|En efectivo=In cash
Order breakfast|Con adds an ingredient. Sin leaves it out. Put the drink before the modification.|Un café sin azúcar=A coffee without sugar|Quiero pan con queso=I want bread with cheese|Agua, por favor=Water, please|La cuenta, por favor=The bill, please

Numbers & shopping|— ¿Cuánto cuesta la camisa? — Cuesta veinte euros.
Counting things|Uno becomes un before a masculine noun and una before a feminine noun.|Un euro=One euro|Dos euros=Two euros|Tres libros=Three books|Cuatro bolsas=Four bags
Prices|Cuesta refers to one thing. Cuestan agrees with a plural subject.|Cinco euros=Five euros|Diez euros=Ten euros|Cuesta veinte euros=It costs twenty euros|¿Cuánto cuestan?=How much do they cost
Colors and sizes|Color adjectives agree in number and often gender. Azul has the same singular form for both genders.|La camisa roja=The red shirt|El vestido azul=The blue dress|Una talla pequeña=A small size|Zapatos negros=Black shoes
Visit a market|Use este with a masculine noun and esta with a feminine one when pointing to something nearby.|Esta camisa=This shirt|Este libro=This book|Quiero dos bolsas=I want two bags|Cuestan diez euros=They cost ten euros

Time & routine|— ¿A qué hora empieza la clase? — A las ocho de la mañana.
Telling time|Say es la una for one o’clock. Use son las for other hours.|Es la una=It's one o'clock|Son las ocho=It's eight o'clock|A las nueve=At nine|Son las seis y media=It's half past six
Days of the week|Days take a lowercase initial in ordinary Spanish sentences. El lunes is on Monday, los lunes is on Mondays.|Hoy es lunes=Today is Monday|Mañana es martes=Tomorrow is Tuesday|El viernes=On Friday|Los domingos=On Sundays
A typical day|Reflexive me comes before the conjugated verb when describing what you do to yourself.|Me levanto=I get up|Desayuno en casa=I have breakfast at home|Voy al trabajo=I go to work|Me acuesto tarde=I go to bed late
Arrange a meeting|Use a before the hour to specify when an activity happens.|A la una=At one|Me levanto a las seis=I get up at six|Trabajo los lunes=I work on Mondays|Nos vemos el viernes=See you on Friday

Getting around|— ¿Dónde está la estación? — Sigue recto y gira a la derecha.
Places in town|Dónde has an accent in a question. Use está to locate a single place.|La estación=The station|El museo=The museum|¿Dónde está el banco?=Where is the bank|La plaza=The square
Directions|These short directions use informal singular commands. Gira is from girar.|Sigue recto=Go straight|Gira a la derecha=Turn right|A la izquierda=To the left|Está cerca=It is nearby
Public transport|A and el contract to al. Use en before a means of transport.|Voy en tren=I go by train|Un billete a Toledo=A ticket to Toledo|Voy al centro=I'm going downtown|La parada de autobús=The bus stop
Find your way|De and el combine as del. Use cerca de for near a particular place.|Está cerca del museo=It is near the museum|Gira a la izquierda=Turn left|Voy a la estación=I'm going to the station|Un billete, por favor=One ticket, please

Work & school|— ¿Qué estudias? — Estudio música y trabajo en una tienda.
Daily tasks|Regular verbs in -ar often take -o for I and -as for informal you.|Estudio música=I study music|Trabajo en una tienda=I work in a shop|¿Qué estudias?=What do you study|Leo un libro=I read a book
In class|A direct question can keep statement word order. Question marks signal the change in intonation.|Tengo una pregunta=I have a question|¿Puedes repetir?=Can you repeat that|Más despacio=More slowly|No lo sé=I don't know
Online|Necesitar can take a noun or an infinitive. Ordenador is common in Spain, computadora in much of Latin America.|El ordenador=The computer|La contraseña=The password|Necesito ayuda=I need help|Envío un mensaje=I send a message
Join a class|Use porque to give a reason and por qué to ask for one.|¿Por qué estudias español?=Why do you study Spanish|Necesito un libro=I need a book|Trabajo en casa=I work at home|¿Puedes hablar más despacio?=Can you speak more slowly

Free time|— ¿Te gusta nadar? — Sí, pero prefiero caminar.
Things you enjoy|With gustar, the thing enjoyed controls the verb. Use gustan with plural things.|Me gusta leer=I like reading|Me gustan los libros=I like books|¿Te gusta nadar?=Do you like swimming|No me gusta correr=I don't like running
Making plans|Ir a plus an infinitive describes a plan. The second verb keeps its dictionary form.|Voy a salir=I'm going to go out|Vamos a bailar=We're going to dance|¿Quieres venir?=Do you want to come|Prefiero caminar=I prefer walking
The weather|Spanish uses hace in several weather phrases. Llueve is a verb on its own.|Hace sol=It's sunny|Hace frío=It's cold|Está nublado=It's cloudy|Llueve=It's raining
Plan a weekend|Combine a time, a plan and an activity. Mañana can mean tomorrow when used without an article.|Mañana voy a nadar=Tomorrow I'm going to swim|Me gusta bailar=I like dancing|Vamos al parque=We're going to the park|Hoy hace sol=Today it's sunny

Travelling|— Tengo una reserva a nombre de Ana Ruiz. — Perfecto, aquí tiene la llave.
At reception|Use tener for something you have. Tengo is the irregular first person singular.|Tengo una reserva=I have a reservation|Una habitación doble=A double room|Para dos noches=For two nights|La llave=The key
Asking for services|Se incluye can mean something is included without stating who provides it.|¿Se incluye el desayuno?=Is breakfast included|¿Hay wifi?=Is there Wi-Fi;Is there wifi|Necesito una toalla=I need a towel|El ascensor=The elevator
Talking about yesterday|Fui is the first person simple past of ir when followed by a destination. Regular -ar verbs take -é here.|Ayer llegué tarde=Yesterday I arrived late|Fui al museo=I went to the museum|Visité la plaza=I visited the square|Compré un billete=I bought a ticket
Check in|Use para to give the duration of a booking. En España, a planta baja is the ground floor.|Una habitación para dos=A room for two|Ayer visité el centro=Yesterday I visited the city center|¿Dónde está el ascensor?=Where is the elevator|Tengo la llave=I have the key

Everyday needs|— ¿Qué te pasa? — Me duele la cabeza. Necesito descansar.
How you feel|Tener is used in expressions for hunger and thirst. These are nouns, so you literally have hunger or thirst.|Tengo hambre=I'm hungry|Tengo sed=I'm thirsty|Tengo sueño=I'm sleepy|Tengo frío=I feel cold
Describing a problem|Duele agrees with a singular body part and duelen with a plural one. Use the definite article.|Me duele la cabeza=My head hurts|Me duelen los pies=My feet hurt|Me duele la espalda=My back hurts|¿Qué te pasa?=What's wrong
Asking for help|Use poder with an infinitive to ask whether someone can help. Puede addresses someone formally.|¿Puede ayudarme?=Can you help me|Busco una farmacia=I'm looking for a pharmacy|Necesito descansar=I need to rest|Estoy mejor=I feel better
Explain what you need|Use y to link related ideas. Tengo que introduces something you need to do.|Tengo que descansar=I have to rest|Tengo sed y hambre=I'm thirsty and hungry|Necesito agua=I need water|Hoy estoy mejor=I feel better today

A day in Spain|— ¿Quedamos mañana? — Sí, a las diez en la plaza. — ¡Hasta mañana!
Invitations|Quedar can mean arranging to meet. Use quedamos with a questioning tone to make a suggestion.|¿Quedamos mañana?=Shall we meet tomorrow|¿A qué hora?=At what time|Me parece bien=That sounds good|Hasta mañana=See you tomorrow
Sharing news|Ayer sets a past time. The accent in comí and salí marks a past-tense ending.|Comí con mi familia=I ate with my family|Salí con mis amigos=I went out with my friends|Fue divertido=It was fun|Llegué en tren=I arrived by train
Looking ahead|Combine an intention with a destination or time. After quiero and puedo, use the infinitive directly.|Quiero volver=I want to return|Puedo ir mañana=I can go tomorrow|Voy a estudiar más=I'm going to study more|La semana que viene=Next week
Beginner review|Contrast finished events with upcoming plans. Look for time words before choosing the verb form.|Ayer fui a la plaza=Yesterday I went to the square|Hoy trabajo en casa=Today I work at home|Mañana voy a viajar=Tomorrow I'm going to travel|¿Quedamos a las diez?=Shall we meet at ten`
const fr = `First steps|— Bonjour, comment ça va ? — Très bien, merci.
Say hello|Bonjour is a daytime greeting. Salut is informal and can also mean goodbye.|Bonjour=Hello;Good morning|Bonsoir=Good evening|À demain=See you tomorrow|Merci=Thank you;Thanks
Meeting people|Je becomes j’ before a vowel. The two words sound connected.|Je m’appelle Léa=My name is Léa|Et toi ?=And you|Ça va bien=I'm well|À bientôt=See you soon

At a bakery|— Vous désirez ? — Un croissant, s’il vous plaît.
Order a snack|Un introduces masculine nouns, une feminine ones.|Un croissant=A croissant|Une baguette=A baguette|Un café=A coffee|S’il vous plaît=Please`
const it = `First steps|— Ciao, come stai? — Bene, grazie.
First greetings|Ciao works with friends when you arrive or leave. Buongiorno is more formal.|Ciao=Hi;Hello|Buongiorno=Good morning|A domani=See you tomorrow|Grazie=Thank you;Thanks
Say your name|Mi chiamo is a natural introduction. Come ti chiami addresses one person informally.|Mi chiamo Luca=My name is Luca|Come ti chiami?=What's your name|E tu?=And you|Piacere=Nice to meet you

In town|— Dov’è la piazza? — Vicino alla stazione.
Find the square|La and il are singular articles. Dov’è asks where one thing is.|La piazza=The square|La stazione=The station|Il centro=The center|Dov’è il museo?=Where is the museum`
export function units(raw: string) {
  return raw.split('\n\n').map((block, i) => {
    const [head, ...lines] = block.split('\n')
    const [title, context] = head.split('|')
    return {
      title,
      paid: false,
      lessons: lines.map((line, j) => {
        const [name, note, ...pairs] = line.split('|')
        const words = pairs.map((p) => p.split('='))
        const targets = words.map((w) => w[0]),
          gloss = words.map((w) => w[1].split(';')[0])
        const questions = words.map(([word, en], k) => {
          const explain = word + ' • ' + gloss[k] + '. ' + note
          const basic = {
            target: word,
            explain,
            accept: en.split(';'),
            options: gloss,
          }
          if (k === 0)
            return { ...basic, kind: 'choice', prompt: 'What does this mean?' }
          if (k === 1)
            return { ...basic, kind: 'listen', prompt: 'Choose what you hear.' }
          if (k === 2)
            return {
              ...basic,
              kind: 'build',
              prompt: gloss[k],
              accept: [word],
              options: word
                .split(' ')
                .concat(targets[(k + 1) % 4].split(' ')[0]),
            }
          if (word.includes(' ')) {
            const parts = word.split(' '),
              last = parts.pop()!
            return {
              ...basic,
              kind: 'blank',
              prompt: parts.join(' ') + ' ___  ·  ' + gloss[k],
              accept: [last],
              options: [...new Set(targets.map((x) => x.split(' ').at(-1)!))],
            }
          }
          return {
            ...basic,
            kind: 'translate',
            prompt: gloss[k],
            accept: [word],
            options: [],
          }
        })
        questions.push({
          kind: j === 3 ? 'dictate' : 'context',
          target: targets[0],
          prompt:
            j === 3
              ? 'Write what you hear.'
              : 'How do you say “' + gloss[0] + '”?',
          accept: [targets[0]],
          options: j === 3 ? [] : targets,
          explain: note,
        })
        return lessonSchema.parse({
          title: name,
          note,
          context,
          words: words.map(([a], k) => [a, gloss[k]]),
          questions,
        })
      }),
    }
  })
}
export const catalog = [
  { id: 'es', title: 'Spanish foundations', units: units(es) },
  { id: 'fr', title: 'French essentials', units: units(fr) },
  { id: 'it', title: 'Italian essentials', units: units(it) },
]
