export const levels = ['A1', 'A2', 'B1', 'B2'] as const
export type Level = (typeof levels)[number]
export const regions = {
  es: 'es-ES',
  de: 'de-DE',
  it: 'it-IT',
  fr: 'fr-FR',
} as const
export type Lang = keyof typeof regions
export const targets = { A1: 20, A2: 25, B1: 30, B2: 35 }
// Rows align a communicative task with four distinct linguistic paths.
const map: Record<Level, string> = {
  A1: `Meet a neighbour|llamarse and tú|heißen and du|chiamarsi and tu|s’appeler and tu
Find a time to meet|ser for hours|um and am|alle and il|à and le
Introduce friends and family|mi versus mis|mein and meine|articles with family names|mon and ma
Order a meal|querer and para mí|möchten with accusative|vorrei and partitives|du, de la, des
Spell a name and confirm a number|cómo and cuál|question word order|come and quale|comment and quel
Say where you live|ser de and vivir en|aus and in|essere di and abitare a|à, en, au
Describe a room|hay and estar|es gibt + accusative|c’è and ci sono|il y a and voici
Talk about morning routines|reflexive verbs|separable prefixes|reflexive mi and ti|se lever and elision
Ask for directions|a la and al|wo and wohin|a and in with places|au and à la
Describe a person|gender and agreement|sein + adjective|adjectives in -e|feminine adjective forms
Share likes|gustar|gern and mögen|piacere|aimer + infinitive
Choose clothes|este and esta|dieser and diese|questo and quello|ce and cette
Read a simple timetable|de…a|von…bis|da…a|de…à
Compare the weather|hacer and llover|impersonal es|fare and weather|il fait
Plan a weekend|ir a|wollen|andare a|aller + infinitive
Ask about school|regular -ar verbs|verb-second clauses|regular -are verbs|regular -er verbs
Buy groceries|numbers and kilos de|kein with nouns|quantities with di|quantities with de
Give contact details|tener|haben|avere|avoir
Request help politely|poder|können|potere|pouvoir
Arrange a day out|y, pero, porque|und, aber, denn|e, ma, perché|et, mais, parce que`,
  A2: `Rebook a journey|preterite of perder|Perfekt with haben|passato prossimo with avere|passé composé with avoir
Return a purchase|direct object pronouns|accusative pronouns|lo, la, li, le|le, la, les
Choose a training course|comparatives with que|comparatives with als|più…di|plus…que
Explain yesterday’s work|indefinido regular|Partizip II|regular participles|participle forms
Plan a hobby project|simple future|werden + infinitive|futuro semplice|futur simple
Check in at a hotel|usted requests|Sie imperatives|Lei requests|vous imperatives
Describe a route|ir and venir|Perfekt with sein|essere with motion|être with motion
Share travel memories|imperfecto|Präteritum of sein|imperfetto|imparfait
Rent a bicycle|por versus para|für and ohne|per and da|pour and pendant
Make invitations|te apetece|dative pronouns|ti va di|ça te dit
Decline a suggestion|negative imperatives|nicht placement|non + infinitive|ne…plus
Arrange deliveries|indirect objects|geben + dative|gli and le|lui and leur
Follow a recipe|tú commands|informal imperatives|tu commands|imperative pronouns
Discuss neighbourhood changes|antes and ahora|früher and heute|prima and adesso|avant and maintenant
Tell a short anecdote|cuando|als versus wenn|quando|quand
Report a lost item|possessives|possessive endings|possessive articles|possessive determiners
Explain a missed appointment|acabar de|weil clauses|appena + participle|venir de
Take a phone message|decir que|dass clauses|dire che|dire que
Arrange a shared flat|estar + gerund|two-way prepositions|stare + gerund|être en train de
Read event notices|relative que|simple relatives|relative che|qui and que
Discuss work hours|desde hace|seit + dative|da with present|depuis
Ask for recommendations|superlatives|am + superlative|relative superlatives|le plus
Offer directions|seguir recto|bis zu and entlang|fino a|jusqu’à
Explain a change of plans|volver a|wieder and noch|di nuovo|encore
Resolve a booking issue|present perfect|modal past forms|conditional requests|conditionnel de politesse`,
  B1: `Negotiate a deadline|present subjunctive requests|subordinate clause order|congiuntivo after requests|subjonctif after requests
Reconstruct a misunderstanding|imperfect and preterite|past narrative forms|imperfetto and passato prossimo|imparfait and passé composé
Review a cultural event|parecer que|finden and halten für|secondo me|à mon avis
Tell a family story|soler|damals and früher|essere solito|avoir l’habitude de
Describe a turning point|pluscuamperfecto|Plusquamperfekt|trapassato prossimo|plus-que-parfait
Propose a solution|podríamos|Konjunktiv II|potremmo|on pourrait
Explain a procedure|se impersonal|werden passive|si impersonale|on as subject
Ask for clarification|indirect questions|ob clauses|indirect questions with se|indirect questions
Write meeting notes|reported statements|reported dass clauses|indirect speech|discours indirect
Recommend a book|lo que|was as relative|quello che|ce qui and ce que
Present a local tradition|hace…que|seitdem|da quando|cela fait…que
Compare two cities|tan…como|so…wie|così…come|aussi…que
Draft a complaint|condicional simple|würde forms|condizionale semplice|conditionnel présent
Mediate a disagreement|aunque|obwohl|anche se|même si
Request an extension|para que|damit|affinché|pour que
Explain a project goal|para + infinitive|um…zu|per + infinitive|pour + infinitive
Report a technical issue|se me|lassen|farcela|faire + infinitive
Describe a job interview|relative quien|dative relatives|relative cui|relative dont
Give a short presentation|primero and luego|zunächst and danach|anzitutto and poi|d’abord and ensuite
Express doubt|dudar que|vielleicht and wohl|dubitare che|douter que
Give conditional advice|si + present|falls|se + present|si + présent
Review a volunteer project|participles|nominal infinitives|past participle agreement|past participle agreement
Discuss a news story|passive ser|state passive|passive essere|passive être
Describe a continuing trend|llevar + gerund|immer mehr|continuare a|continuer à
Reflect on learning|dejar de|aufhören zu|smettere di|arrêter de
Suggest an improvement|es mejor que|sollten|sarebbe meglio|il vaut mieux
Compare work routines|mientras que|während|mentre|tandis que
Respond to an apology|sentir que|sich entschuldigen für|dispiacere|regretter que
Write a travel account|al + infinitive|nachdem|dopo aver|après avoir
Summarize a team decision|acordar and quedar en|sich einigen auf|decidere di|convenir de`,
  B2: `Evaluate evidence|concession with aunque|concession with zwar…aber|concession with benché|concession with bien que
Challenge a proposal tactfully|conditional hedging|Konjunktiv II distancing|conditional mitigation|conditional hedging
Write an academic abstract|nominalization|Nominalstil|nominalizzazione|nominalisation
Discuss uncertainty|quizá and mood|modal particles|forse and magari|peut-être and inversion
Debate public transport|si + imperfect subjunctive|irrealis|periodo ipotetico|si + imparfait
Contrast formal and casual email|usted register|Sie register|Lei register|vouvoiement
Interpret a research finding|es posible que|könnte and dürfte|è possibile che|il se peut que
Defend a counterargument|sin embargo|dennoch|tuttavia|cependant
Discuss a missed opportunity|conditional perfect|Konjunktiv II past|condizionale passato|conditionnel passé
Report competing accounts|reported tense shift|Konjunktiv I|concordanza dei tempi|concordance des temps
Review an editorial|lo cual|weshalb|il che|ce dont
Explain an ethical dilemma|deber versus deber de|subjective sollen|dovere epistemico|devoir de probabilité
Moderate a panel|turn-taking markers|doch and eben|discourse markers|prise de parole
Qualify a generalization|salvo que|es sei denn|a meno che|à moins que
Compare survey responses|a diferencia de|im Gegensatz zu|a differenza di|contrairement à
Argue for a compromise|con tal de que|vorausgesetzt|purché|à condition que
Explore a metaphor|ponerse las pilas|den Faden verlieren|rompere il ghiaccio|mettre la main à la pâte
Explain a contradiction|pese a|trotz + genitive|nonostante|malgré
Critique a methodology|pasiva refleja|passive alternatives|si passivante|passive alternatives
Give diplomatic feedback|no creo que|indirect criticism|non credo che|je ne pense pas que
Discuss long-term consequences|future perfect|Futur II|futuro anteriore|futur antérieur
Interpret an interview|evidential según|reported sollen|stando a|selon
Write a reference letter|formal relatives|genitive relatives|il quale|lequel
Evaluate a design choice|de ahí que|sodass|cosicché|de sorte que
Explain simultaneous events|gerundio|participial modifiers|gerundio|gérondif
Make a public appeal|exhortative subjunctive|imperative wir|congiuntivo esortativo|impératif collectif
Discuss alternative outcomes|si hubiera|hätte and wäre|se avessi|si + plus-que-parfait
Analyze a cultural review|irony markers|modal particle ja|intonation and mica|ironic understatement
Distinguish fact and inference|resulta que|anscheinend|a quanto pare|il semblerait que
Write a policy brief|de modo que|infolgedessen|di conseguenza|par conséquent
Compare editorial tones|matizar|einschränken|attenuare|nuancer
Negotiate conditions|siempre que|sofern|a patto che|pourvu que
Summarize an extended lecture|topic dislocation|Vorfeld emphasis|dislocazione|mise en relief
Present an independent argument|por un lado…por otro|einerseits…andererseits|da un lato…dall’altro|d’une part…d’autre part
Lead a final discussion|mixed moods|compound clause fields|mixed hypotheticals|complex tense sequencing`,
}
export function blueprint(lang: Lang, level: Level) {
  const col = ['es', 'de', 'it', 'fr'].indexOf(lang) + 1
  return map[level].split('\n').map((line, i) => {
    const parts = line.split('|')
    return {
      index: i + 1,
      level,
      lang,
      objective: parts[0],
      grammar: parts[col],
      lessons: 8,
    }
  })
}
