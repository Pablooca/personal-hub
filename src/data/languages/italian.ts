/**
 * Italiano · Gramática de referencia temática (10 capítulos, apartados A1 → C1).
 * Desde cero (fase 3, cuando el francés ya está asentado): el plan empieza en A1.
 */
import { chapter, deck, sec, vocab, w, type Course } from '../../lib/languages.ts'

// =============================================================== Cap. 01
const CAP01 = chapter('Cap01', 'Fonética, ortografía y reglas de lectura', 'Leer en voz alta con la pronunciación correcta, sobre todo c/g, gl, gn, sc y las consonantes dobles.', {
  sections: [
    sec('A1', 'Alfabeto, c/g, ch/gh, sc, gl, gn', 'El italiano se lee como se escribe, con unas pocas reglas para c, g y algunos grupos consonánticos.', `
R: c y g son "duras" ante a, o, u y consonante (casa, gatto) y "dulces" ante e, i: ce/ci = [tʃ] (cena, ciao), ge/gi = [dʒ] (gelato, giorno).
R: ch y gh mantienen el sonido duro ante e, i: chiesa [kj], spaghetti [g].
R: sc ante e, i = [ʃ] (scena, sciare); sch = [sk] (scherzo, schiena).
R: gn = ñ (bagno, gnocchi); gli = [ʎ], parecida a la ll tradicional (figlio, famiglia).
R: La i tras c/g/sc ante otra vocal no suena: ciao [tʃao], giallo [dʒallo], scienza.
R: h nunca suena; solo sirve para endurecer c/g o en ho, hai, ha, hanno.
T: Grafía → sonido | Grafía | Sonido | Ejemplo
| ca, co, cu | [k] | casa, cosa, cucina
| ce, ci | [tʃ] (ch española) | cena, cinema
| che, chi | [k] | che, chiave
| ge, gi | [dʒ] (y inglesa en "joy") | gente, giro
| sce, sci | [ʃ] | pesce, sci
| gn | [ɲ] (ñ) | lasagna, sogno
| gli | [ʎ] | moglie, aglio
E: Ciao, mi chiamo Giulia e sono di Genova. || Hola, me llamo Giulia y soy de Génova.
E: Il figlio di Gianni studia scienze. || El hijo de Gianni estudia ciencias.
X: ✗ Leer "chi" como [tʃi]: chi = [ki] (quién).
X: ✗ Pronunciar la h de "ho" (tengo): se lee [o].
`),
    sec('A2', 'Acento tónico y gráfico; apóstrofo y elisión', 'La mayoría de palabras son llanas. El acento gráfico solo se escribe en la última sílaba y en unos pocos monosílabos.', `
R: Acento gráfico obligatorio en las agudas (città, perché, università, caffè, però) y en monosílabos que se distinguirían de otro: è (es) / e (y), là / la, lì / li, sì / si, dà / da, né / ne, sé / se, tè / te.
R: Acento grave (à, è, ì, ò, ù) en la mayoría; agudo (é) en perché, poiché, affinché, né, sé, benché.
R: Elisión con apóstrofo ante vocal: l'amico, un'amica (femenino), dell'acqua, c'è, quest'anno.
R: Palabras esdrújulas frecuentes: telefono, macchina, camera, tavola, sabato, musica, Napoli.
T: Monosílabos acentuados | Con acento | Significado | Sin acento | Significado
| è | es | e | y
| là | allí | la | la (artículo)
| sì | sí | si | se (pronombre)
| dà | da (verbo dare) | da | desde, de
| né | ni | ne | de ello
E: Lui è italiano e lei è spagnola. || Él es italiano y ella es española.
E: C'è un'amica di Laura al telefono. || Hay una amiga de Laura al teléfono.
X: ✗ "e italiano" (y italiano) cuando quieres "es italiano" → ✓ "è italiano".
X: ✗ "un'amico" → ✓ "un amico": el apóstrofo en un' solo con femenino.
X: ✗ "perchè" → ✓ "perché" (acento agudo).
`),
    sec('B1', 'Consonantes dobles, s/z sordas y sonoras', 'Las consonantes dobles se pronuncian más largas y cambian el significado. s y z tienen dos valores.', `
R: Doble = articulación más larga y tensa: pala (pala) / palla (pelota), caro (caro) / carro (carro), sete (sed) / sette (siete), nono (noveno) / nonno (abuelo), papa (papa) / pappa (papilla).
R: s sonora [z] entre vocales y ante consonante sonora (casa en el norte, sbaglio, svelto); sorda [s] al inicio y ante consonante sorda (sole, studio).
R: z sorda [ts] (pizza, grazie) o sonora [dz] (zero, mezzo según región).
R: Raddoppiamento sintattico (centro y sur): tras a, da, tra, è, che, tre… la consonante siguiente se alarga: a casa [akˈkasa], tre volte.
T: Pares mínimos | Simple | Doble
| pala (pala) | palla (pelota)
| caro (caro) | carro (carro)
| sete (sed) | sette (siete)
| nono (noveno) | nonno (abuelo)
| capello (pelo) | cappello (sombrero)
E: Ho sete: vorrei un bicchiere d'acqua. || Tengo sed: querría un vaso de agua.
E: Mio nonno ha un cappello nero. || Mi abuelo tiene un sombrero negro.
X: ✗ "Ho fato" → ✓ "Ho fatto": la doble se escribe y se pronuncia.
X: ✗ Pronunciar "anno" (año) como "ano": cambia totalmente el sentido.
`),
    sec('B2', 'Ortografía: acentos, truncamiento y mayúsculas', "Errores ortográficos típicos de nativos y extranjeros: qual è, un po', d eufónica, mayúsculas.", `
R: Truncamiento (sin apóstrofo, la palabra existe sola): qual è, qual era, buon anno, un amico. Excepción con apóstrofo: un po' (de poco), po' es truncamiento con apóstrofo.
R: d eufónica ante la misma vocal: ed ecco, ad andare, od oggi (mejor solo ante la misma vocal: "e anche", "ed egli").
R: Mayúsculas: no en días, meses, idiomas ni gentilicios adjetivos (lunedì, maggio, l'italiano, gli italiani); sí en nombres de pueblos en registro histórico (i Romani) y en tratamiento formal (Lei, La ringrazio).
R: Imperativos truncados con apóstrofo: da' (da), fa' (fai), sta' (stai), va' (vai), di' (dici).
T: Errores frecuentes | Incorrecto | Correcto | Regla
| qual'è | qual è | truncamiento
| un pò | un po' | apóstrofo, no acento
| perchè | perché | acento agudo
| sè stesso | sé stesso / se stesso | ambos admitidos
| Lunedì 5 Maggio | lunedì 5 maggio | minúscula
E: Qual è il tuo libro preferito? || ¿Cuál es tu libro favorito?
E: Aspetta un po', arrivo subito! || ¡Espera un poco, ya voy!
X: ✗ "qual'è" (muy frecuente) → ✓ "qual è".
X: ✗ "un pò" → ✓ "un po'".
`),
    sec('C1', 'Variedades regionales y registro', 'El italiano estándar convive con fuertes variantes regionales. Reconocerlas evita malentendidos y permite elegir el registro.', `
R: Norte: s intervocálica sonora (casa [ˈkaza]), vocales e/o con apertura distinta, pérdida del passato remoto en el habla.
R: Toscana: gorgia (c, t, p aspiradas entre vocales: la casa [la ˈhasa]).
R: Sur: raddoppiamento sintattico marcado, uso del passato remoto en el habla, "stare" por "essere" (sto stanco).
R: Registro: tú (tu), usted (Lei con verbo en 3.ª persona), "Voi" de respeto en el sur; "egli/ella/esso" solo en textos formales (oral: lui/lei).
R: Formas literarias o arcaicas que aparecen en textos cultos: dittonghi mobili (nuovo/novità, buono/bontà), "codesto", formas verbales como "fia", "dee" (literatura antigua).
T: Variación | Rasgo | Ejemplo
| norte | s sonora intervocálica | casa [ˈkaza]
| Toscana | gorgia | la casa [la ˈhasa]
| sur | stare = essere | Sto stanco (= Sono stanco)
| registro formal | egli / ella | Egli affermò che…
E: Mi scusi, Lei è di Napoli? || Disculpe, ¿es usted de Nápoles?
E: Egli sostenne che la riforma fosse necessaria. || Él sostuvo que la reforma era necesaria.
X: Entender ≠ imitar: en el examen escrito usa el estándar ("Sono stanco", "lui/lei").
X: ✗ "Lei" de cortesía con concordancia en femenino para un hombre en el adjetivo: "Lei è stanco?" (a un hombre) es lo normal hoy.
`),
  ],
  decks: [
    deck('D1', 'Saluti e presentazioni', vocab(`
ciao | — | hola; adiós (informal) | Ciao Marco, come stai?
buongiorno | — | buenos días | Buongiorno signora, come sta?
buonasera | — | buenas tardes/noches | Buonasera, avete un tavolo libero?
arrivederci | ArrivederLa (formal) | adiós | Grazie e arrivederci!
a presto | — | hasta pronto | Ci vediamo a presto!
grazie | grazie mille | gracias | Grazie mille per l'aiuto.
prego | — | de nada; adelante | Grazie! – Prego!
per favore | per piacere | por favor | Un caffè, per favore.
chiamarsi | mi chiamo | llamarse | Come ti chiami? – Mi chiamo Pablo.
il nome | i nomi | el nombre | Qual è il tuo nome?
il cognome | i cognomi | el apellido | Il mio cognome è García.
piacere | — | encantado | Piacere, sono Luca.
abitare | abito | vivir (residir) | Abito a Valencia.
il paese | i paesi | el país; el pueblo | La Spagna è un bel paese.
spagnolo | spagnola (f.) | español | Sono spagnolo, lei è spagnola.
la lingua | le lingue | la lengua | Parlo tre lingue.
parlare | parlo | hablar | Parli italiano?
l'età (f.) | le età | la edad | Quanti anni hai? – Ho trent'anni.
il lavoro | i lavori | el trabajo | Che lavoro fai?
l'ingegnere (m./f.) | gli ingegneri | el ingeniero | Faccio l'ingegnere informatico.
d'accordo | — | de acuerdo, vale | Ci vediamo domani? – D'accordo!
`),
    ),
  ],
  writings: [
    w('A1', 'Mi presento', '60-80', 'Scrivi un messaggio per presentarti in un forum di scambio linguistico: nome, età, nazionalità, città, lavoro, lingue e perché studi l’italiano.', 'Nome ed età; città e lavoro; lingue che parli; perché studi l’italiano', 'essere / avere; mi chiamo; Ho … anni; acentos (è, perché)'),
    w('B2', 'Le difficoltà della pronuncia', '160-200', 'Scrivi un articolo per il blog della tua scuola: quali difficoltà ha uno spagnolo con la pronuncia e l’ortografia italiana e come superarle?', 'Suoni difficili; doppie; accenti e apostrofi; consigli', 'Ortografía (qual è, un po’); conectores (innanzitutto, inoltre, infine); imperativo de consejo'),
    w('C1', 'Italiano standard e dialetti', '220-260', 'Scrivi un saggio breve: i dialetti italiani sono una ricchezza da proteggere o un ostacolo all’unità linguistica?', 'Situazione attuale; argomenti a favore; argomenti contro; posizione argomentata', 'Registro formal (egli, codesto en citas); congiuntivo (benché, affinché); connettivi colti (tuttavia, nondimeno)'),
  ],
  exercises: `
choice | A1 | ¿Cómo se pronuncia "chi"? | [ki] | ch + i = sonido duro. | [tʃi]; [ki]; [ʃi]
choice | A1 | ¿Cómo suena "gn" en "bagno"? | como ñ | gn = [ɲ]. | como gn española; como ñ; como n
choice | A1 | ¿Cómo suena "sc" en "sci"? | [ʃ] (sh) | sc + i = [ʃ]. | [sk]; [ʃ] (sh); [s]
cloze | A2 | Lui ___ italiano. (es) | è | è (verbo) lleva acento. |
fix | A2 | Perchè non vieni? | Perché non vieni? | perché lleva acento agudo. |
fix | A2 | Ho un'amico a Roma. | Ho un amico a Roma. | un' solo con femenino. |
choice | B1 | "nonno" significa… | abuelo | Con doble n: nonno (abuelo); nono (noveno). | noveno; abuelo
cloze | B1 | Ho ___ : vorrei dell'acqua. (sed) | sete | sete (sed) / sette (siete). |
fix | B2 | Qual'è il problema? | Qual è il problema? | Truncamiento sin apóstrofo. |
fix | B2 | Aspetta un pò. | Aspetta un po'. | po' con apóstrofo. |
fix | B2 | Ci vediamo Lunedì 5 Maggio. | Ci vediamo lunedì 5 maggio. | Días y meses en minúscula. |
choice | C1 | "Sto stanco" (sur) en estándar es… | Sono stanco | stare por essere es regional. | Sono stanco; Ho stanco; Sto stanchezza
choice | C1 | En un texto formal, "lui" puede aparecer como… | egli | egli es el pronombre culto. | esso; egli; ello
`,
})

// =============================================================== Cap. 02
const CAP02 = chapter('Cap02', 'El sintagma nominal: artículos, género, plural y determinantes', "Elegir entre il, lo, l', i, gli, le, hacer los plurales irregulares y usar partitivos, posesivos y demostrativos.", {
  sections: [
    sec('A1', 'Artículos determinados e indeterminados', 'El italiano tiene más artículos que el español porque dependen del sonido inicial de la palabra siguiente.', `
R: Masculino singular: il (ante consonante: il libro), lo (ante s + consonante, z, gn, ps, y, x: lo studente, lo zaino), l' (ante vocal: l'amico).
R: Masculino plural: i (de il: i libri), gli (de lo y l': gli studenti, gli amici).
R: Femenino: la (la casa), l' (ante vocal: l'amica), plural le (le case, le amiche).
R: Indeterminados: un (un libro, un amico), uno (uno studente, uno zaino), una (una casa), un' (un'amica).
R: El artículo depende de la palabra que va justo detrás: il ragazzo / lo stesso ragazzo / l'altro ragazzo.
T: Artículos | Ante… | Det. sg. | Det. pl. | Indet.
| consonante (m.) | il | i | un
| s+cons., z, gn, ps (m.) | lo | gli | uno
| vocal (m.) | l' | gli | un
| consonante (f.) | la | le | una
| vocal (f.) | l' | le | un'
E: Lo studente legge il giornale e gli amici guardano la partita. || El estudiante lee el periódico y los amigos ven el partido.
E: Ho un'amica a Milano e uno zio a Torino. || Tengo una amiga en Milán y un tío en Turín.
X: ✗ "il studente" → ✓ "lo studente".
X: ✗ "i amici" → ✓ "gli amici".
X: ✗ "un'amico" → ✓ "un amico".
`),
    sec('A2', 'Género y plurales irregulares', 'La mayoría: -o → -i, -a → -e, -e → -i. Hay grupos con cambios ortográficos y plurales irregulares que conviene memorizar.', `
R: -co/-go: llanas → -chi/-ghi (il fuoco → i fuochi, il lago → i laghi); esdrújulas → -ci/-gi (il medico → i medici). Excepciones: amico → amici, greco → greci.
R: -ca/-ga → -che/-ghe (l'amica → le amiche); -cia/-gia → -ce/-ge si hay consonante delante (la spiaggia → le spiagge), -cie/-gie si hay vocal (la camicia → le camicie).
R: Invariables: palabras acentuadas en la última (la città → le città), monosílabos (il re), extranjerismos (il bar → i bar), en -i (la crisi → le crisi) y abreviaturas (la foto → le foto, la moto, il cinema).
R: Irregulares: l'uomo → gli uomini, il dio → gli dei, la mano → le mani, l'uovo → le uova, il paio → le paia, il braccio → le braccia, il dito → le dita.
R: -ista: masculino y femenino (il/la turista; plural i turisti / le turiste).
T: Plurales | Singular | Plural | Regla
| il libro / la casa | i libri / le case | -o → -i, -a → -e
| il fiore | i fiori | -e → -i
| l'amico / il medico | gli amici / i medici | -co → -ci
| il gioco | i giochi | -co → -chi
| la città | le città | invariable
| l'uovo | le uova | irregular (fem. en -a)
E: Ho comprato sei uova e due paia di scarpe. || He comprado seis huevos y dos pares de zapatos.
E: Le città italiane hanno molte spiagge bellissime. || Las ciudades italianas tienen muchas playas preciosas.
X: ✗ "le cittàs" / "le città" ✓ (invariable).
X: ✗ "gli uomos" → ✓ "gli uomini".
X: Género distinto del español: il latte, il fiore, il mare, il sangue, il ponte, il miele, la fronte.
`),
    sec('B1', 'Partitivo, posesivos y demostrativos', 'El partitivo (del, della, dei…) indica cantidad indeterminada. El posesivo va con artículo salvo con parientes en singular.', `
R: Partitivo = di + artículo: del pane, dello zucchero, dell'acqua, della frutta, dei biscotti, degli spaghetti, delle mele. En plural equivale a "unos/algunos".
R: Posesivos con artículo: il mio libro, la tua casa, i suoi amici, le nostre idee; "loro" es invariable: il loro cane, la loro casa.
R: Sin artículo: parientes en singular sin modificar (mia madre, tuo fratello). Con artículo: en plural (i miei genitori), con "loro" (la loro madre), con adjetivo o diminutivo (la mia sorellina, la mia cara zia), con mamma/papà (la mia mamma).
R: Demostrativos: questo (cerca), quello (lejos) declinado como el artículo: quel ragazzo, quello studente, quell'albero, quei ragazzi, quegli studenti, quella casa, quelle case.
T: quello como artículo | Artículo | quello
| il | quel libro
| lo | quello zaino
| l' | quell'amico
| i | quei libri
| gli | quegli amici
| la / le | quella casa / quelle case
E: Mia sorella e i miei genitori vivono a Bologna. || Mi hermana y mis padres viven en Bolonia.
E: Vorrei del pane e delle olive. || Querría pan y unas aceitunas.
X: ✗ "la mia madre" → ✓ "mia madre". ✗ "miei genitori" → ✓ "i miei genitori".
X: ✗ "quelli libri" → ✓ "quei libri".
X: ✗ "il suo" para "de ellos" → ✓ "il loro".
`),
    sec('B2', 'Artículo con nombres geográficos, dobles plurales y compuestos', 'Matices de uso del artículo y plurales con significado distinto.', `
R: Países, regiones, continentes, ríos y montes llevan artículo (l'Italia, la Toscana, il Po, le Alpi); ciudades no (Roma, Milano) salvo il Cairo, L'Aquila, La Spezia.
R: Con in + país femenino singular sin artículo (in Italia, in Spagna), pero con artículo si es plural o lleva adjetivo (negli Stati Uniti, nell'Italia del Nord).
R: Dobles plurales: il braccio → i bracci (de un río, una lámpara) / le braccia (del cuerpo); il muro → i muri (paredes) / le mura (murallas); il membro → i membri (socios) / le membra (miembros del cuerpo); il filo → i fili / le fila (de una conspiración).
R: Compuestos: il capoluogo → i capoluoghi, il capostazione → i capistazione, il pomodoro → i pomodori, l'asciugamano → gli asciugamani, il portafoglio → i portafogli, il cavolfiore → i cavolfiori.
T: Dobles plurales | Singular | Plural masc. | Plural fem.
| il braccio | i bracci (de un río) | le braccia (del cuerpo)
| il muro | i muri (paredes) | le mura (murallas)
| il membro | i membri (socios) | le membra (del cuerpo)
| il ciglio | i cigli (bordes) | le ciglia (pestañas)
| l'osso | gli ossi (de animal) | le ossa (del esqueleto)
E: Le mura di Lucca sono lunghe più di quattro chilometri. || Las murallas de Lucca miden más de cuatro kilómetros.
E: Abbiamo viaggiato negli Stati Uniti e nell'Italia del Sud. || Hemos viajado por Estados Unidos y por el sur de Italia.
X: ✗ "Vivo in l'Italia" → ✓ "Vivo in Italia".
X: ✗ "Ho visitato Toscana" → ✓ "Ho visitato la Toscana".
`),
    sec('C1', 'Alterados, falsos alterados y sustantivación', 'Los sufijos alterativos dan matices de tamaño y valoración; algunos sustantivos solo lo parecen.', `
R: Diminutivos: -ino, -etto, -ello, -uccio (gattino, casetta, alberello); aumentativos: -one (librone, ragazzone; a menudo pasan a masculino: la porta → il portone); despectivos: -accio, -astro (tempaccio, giovinastro); atenuativos: -iccio, -ognolo (malaticcio, giallognolo).
R: Falsos alterados (palabras independientes): il mattone (ladrillo, no "gran mato"), il burrone (barranco), il bottone (botón), il tacchino (pavo), il limone, il cerotto (tirita), il fumetto (cómic), il rubinetto (grifo).
R: Sustantivación: con artículo cualquier palabra puede ser sustantivo: il bello (lo bello), il perché (el porqué), il sapere (el saber), i pro e i contro.
T: Sufijos alterativos | Sufijo | Valor | Ejemplo
| -ino / -etto | pequeño, afectivo | un caffettino, una casetta
| -one | grande | un librone, un portone
| -accio | despectivo | una parolaccia (palabrota)
| -astro | despectivo / aproximado | un poetastro, biancastro
| falso alterado | palabra nueva | il mattone, il burrone
E: Ci beviamo un caffettino prima di cominciare? || ¿Nos tomamos un cafecito antes de empezar?
E: Non dire parolacce davanti ai bambini! || ¡No digas palabrotas delante de los niños!
X: ✗ Interpretar "il fumetto" como "pequeño humo": es el cómic.
X: El aumentativo en -one cambia a menudo el género: la donna → il donnone (coloquial), la porta → il portone.
`),
  ],
  decks: [
    deck('D1', 'Cibo e bevande', vocab(`
il pane | i pani | el pan | Compro il pane tutte le mattine.
il formaggio | i formaggi | el queso | Il parmigiano è un formaggio stagionato.
la carne | le carni | la carne | Non mangio carne rossa.
il pesce | i pesci | el pescado; el pez | Il venerdì mangiamo pesce.
la verdura | le verdure | la verdura | Mangia più verdura!
la frutta | — (sg. colectivo) | la fruta | Per dessert c'è frutta fresca.
la mela | le mele | la manzana | Vorrei un chilo di mele.
l'acqua (f.) | le acque | el agua | Una bottiglia d'acqua naturale, per favore.
il vino | i vini | el vino | Preferisci vino rosso o bianco?
la birra | le birre | la cerveza | Due birre alla spina, per favore.
il latte | — | la leche | Prendo il caffè con un po' di latte.
lo zucchero | gli zuccheri | el azúcar | Vuoi dello zucchero?
il burro | — | la mantequilla | Pane, burro e marmellata.
l'uovo (m.) | le uova | el huevo | Ho comprato sei uova.
la colazione | le colazioni | el desayuno | Faccio colazione al bar.
il pranzo | i pranzi | la comida (mediodía) | Il pranzo è all'una.
la cena | le cene | la cena | La cena è pronta!
il conto | i conti | la cuenta | Il conto, per favore.
avere fame | ho fame | tener hambre | Ho una fame da lupi!
buonissimo | buonissima (f.) | buenísimo | Questa pizza è buonissima!
la ricetta | le ricette | la receta | Mi dai la ricetta del tiramisù?
`),
    ),
  ],
  writings: [
    w('A1', 'La mia lista della spesa', '60-80', 'Scrivi un messaggio al tuo coinquilino con la lista della spesa per una cena italiana e chiedigli cosa preferisce.', 'Il menù; gli ingredienti con le quantità; cosa manca in casa; una domanda', 'Artículos determinados e indeterminados; plurales; partitivo (del, della)'),
    w('A2', 'La mia famiglia', '80-100', 'Descrivi la tua famiglia a un amico italiano: chi sono, dove vivono e cosa fanno.', 'Genitori; fratelli o sorelle; altri parenti; un ricordo', 'Posesivos con y sin artículo (mia madre, i miei genitori); plurales irregulares'),
    w('B1', 'Una festa tradizionale', '130-160', 'Racconta una festa tradizionale della tua città a un blog di viaggi italiano: dove, quando, che cosa si mangia.', 'Origine; luogo e data; piatti e bevande; perché visitarla', 'Partitivo; demostrativos (quel, quello, quegli); artículo con nombres geográficos'),
    w('B2', 'Lettera al sindaco', '170-200', 'Scrivi al sindaco della tua città per proporre la riqualificazione delle mura e del centro storico.', 'Situazione attuale; proposte; costi e benefici; richiesta finale', 'Dobles plurales (le mura); compuestos; registro formal (Gentile Sindaco, La ringrazio)'),
  ],
  exercises: `
cloze | A1 | ___ studente legge il giornale. | Lo | lo ante s + consonante. |
cloze | A1 | ___ amici arrivano domani. | Gli | gli ante vocal (plural masculino). |
fix | A1 | Ho un'amico a Roma. | Ho un amico a Roma. | un' solo con femenino. |
fix | A1 | Il zaino è pesante. | Lo zaino è pesante. | lo ante z. |
cloze | A2 | Plural: l'amico → gli ___ | amici | Excepción: amico → amici. |
cloze | A2 | Plural: il gioco → i ___ | giochi | -co llana → -chi. |
cloze | A2 | Ho comprato sei ___ . (huevos) | uova | l'uovo → le uova. |
cloze | B1 | Vorrei ___ pane e ___ olive. | del delle | Partitivo: del, delle. |
fix | B1 | La mia madre è insegnante. | Mia madre è insegnante. | Pariente en singular sin artículo. |
fix | B1 | Quelli libri sono miei. | Quei libri sono miei. | quello ante consonante en plural: quei. |
cloze | B2 | Vivo ___ Italia da due anni. | in | in + país sin artículo. |
choice | B2 | "le mura" significa… | las murallas | i muri = paredes; le mura = murallas. | las paredes; las murallas
choice | C1 | "il mattone" significa… | el ladrillo | Falso alterado. | el gran mate; el ladrillo; el matón
cloze | C1 | Non dire parol___ ! (palabrotas) | acce | -accio despectivo: parolacce. |
`,
})

// =============================================================== Cap. 03
const CAP03 = chapter('Cap03', 'El adjetivo y el adverbio', 'Concordar y colocar el adjetivo, comparar y formar adverbios.', {
  sections: [
    sec('A1', 'Concordancia y posición del adjetivo', 'Dos clases de adjetivos: en -o (cuatro formas) y en -e (dos formas). La mayoría va detrás del nombre.', `
R: Clase 1 (-o/-a/-i/-e): rosso, rossa, rossi, rosse.
R: Clase 2 (-e/-i): grande, grandi (masculino y femenino iguales).
R: Invariables: colores que vienen de nombres (rosa, viola, blu, beige): le camicie rosa.
R: Posición: detrás en general (una macchina rossa, un film italiano); delante los valorativos cortos frecuentes (bello, buono, grande, piccolo, nuovo, vecchio, brutto, bravo).
T: Concordancia | Clase | Masc. sg. | Fem. sg. | Masc. pl. | Fem. pl.
| -o | nero | nera | neri | nere
| -e | felice | felice | felici | felici
| -ista | ottimista | ottimista | ottimisti | ottimiste
E: Ho una casa piccola ma luminosa. || Tengo una casa pequeña pero luminosa.
E: Le ragazze sono molto simpatiche. || Las chicas son muy simpáticas.
X: ✗ "le case grandes" → ✓ "le case grandi".
X: ✗ "simpaticos" → ✓ "simpatici" (-co → -ci en masculino plural; femenino simpatiche).
`),
    sec('A2', 'bello, buono, grande y comparativo', 'bello y buono delante del nombre cambian como el artículo. La comparación se hace con più/meno … di o che.', `
R: bello como el artículo: bel ragazzo, bello studente, bell'albero, bei ragazzi, begli occhi, bella casa, belle case.
R: buono como un/uno: buon giorno, buono studente, buon'idea (fem. con apóstrofo), buona notte.
R: grande puede truncarse ante consonante (gran parte, un gran successo).
R: Comparativo: più / meno + adjetivo + di (antes de nombre o pronombre): "Roma è più grande di Firenze"; + che (antes de adjetivo, verbo, adverbio o preposición): "È più bello che utile", "Più in treno che in aereo".
R: Igualdad: (così) … come / (tanto) … quanto: "È alto come me".
T: bello delante del nombre | Artículo | bello
| il | bel libro
| lo | bello zaino
| l' | bell'albero
| i | bei libri
| gli | begli amici
| la / le | bella casa / belle case
E: Che bel posto! Ci sono begli alberi e belle spiagge. || ¡Qué sitio tan bonito! Hay árboles bonitos y playas preciosas.
E: Mio fratello è più alto di me ma meno sportivo. || Mi hermano es más alto que yo, pero menos deportista.
X: ✗ "un bello ragazzo" → ✓ "un bel ragazzo".
X: ✗ "più grande che Firenze" → ✓ "più grande di Firenze".
`),
    sec('B1', 'Superlativos, comparativos irregulares y adverbios en -mente', 'Superlativo relativo (il più … di) y absoluto (-issimo). Algunos comparativos tienen forma propia.', `
R: Superlativo relativo: il/la/i/le + più/meno + adjetivo + di/tra: "il ragazzo più alto della classe".
R: Superlativo absoluto: -issimo (bellissimo, facilissimo), molto + adj., o prefijos (stra-, super-, ultra-): stracarico.
R: Irregulares: buono → migliore (adj.) / bene → meglio (adv.); cattivo → peggiore / male → peggio; grande → maggiore; piccolo → minore; superlativos orgánicos: ottimo, pessimo, massimo, minimo.
R: Adverbios en -mente: femenino + -mente (lento → lentamente); adjetivos en -le/-re pierden la e (facile → facilmente, regolare → regolarmente).
T: Comparativos irregulares | Positivo | Comparativo | Superlativo
| buono | migliore / più buono | ottimo / buonissimo
| cattivo | peggiore / più cattivo | pessimo / cattivissimo
| bene (adv.) | meglio | benissimo
| male (adv.) | peggio | malissimo
| grande | maggiore / più grande | massimo
E: È il ristorante migliore della città. || Es el mejor restaurante de la ciudad.
E: Parla l'italiano perfettamente e scrive molto bene. || Habla italiano perfectamente y escribe muy bien.
X: ✗ "più migliore" → ✓ "migliore".
X: ✗ "facilemente" → ✓ "facilmente".
X: migliore (adjetivo) ≠ meglio (adverbio): "Questo vino è migliore", "Lui canta meglio".
`),
    sec('B2', 'Adjetivos con cambio de sentido y colores', 'Como en español y francés, algunos adjetivos cambian de significado según la posición.', `
R: Delante = sentido figurado; detrás = literal: un grand'uomo (gran hombre) / un uomo grande (corpulento); un povero uomo (desgraciado) / un uomo povero (sin dinero); un vecchio amico (de hace tiempo) / un amico vecchio (anciano); diverse persone (varias) / persone diverse (distintas); un certo coraggio (cierto) / una notizia certa (segura); un semplice impiegato (un mero empleado) / un impiegato semplice (sencillo).
R: Colores compuestos invariables: gli occhi verde chiaro, le giacche blu scuro.
R: Adjetivos de relación siempre detrás: la politica economica, l'industria tessile.
T: Cambio de sentido | Adjetivo | Delante | Detrás
| grande | un grand'uomo = gran hombre | un uomo grande = grandote
| povero | un pover'uomo = pobre infeliz | un uomo povero = sin dinero
| vecchio | un vecchio amico = de siempre | un amico vecchio = anciano
| diverso | diversi libri = varios | libri diversi = distintos
| certo | un certo signore = un tal señor | una prova certa = segura
E: Ho incontrato un vecchio amico che non vedevo da anni. || Me he encontrado con un viejo amigo al que no veía desde hacía años.
E: Abbiamo letto diversi articoli con opinioni diverse. || Hemos leído varios artículos con opiniones distintas.
X: ✗ "un uomo grande" para "un gran hombre" → ✓ "un grand'uomo / un grande uomo".
X: ✗ "occhi verdi chiari" → ✓ "occhi verde chiaro".
`),
    sec('C1', 'Adverbios cultos y correlaciones', 'Matizadores del registro culto y estructuras comparativas correlativas.', `
R: Adverbios cultos: alquanto (bastante), oltremodo (sobremanera), pressoché (casi), assai (muy, mucho), affatto (en absoluto, con negación: non … affatto), tuttora (todavía hoy), viepiù (cada vez más, literario).
R: Correlativas: tanto più … quanto più; più … più (sin artículo en el habla): "Più studio, più imparo"; quanto più … tanto meno.
R: Comparación con proposición: "È più difficile di quanto pensassi" (con congiuntivo) / "di quello che pensavo".
T: Adverbios cultos | Adverbio | Significado | Ejemplo
| alquanto | bastante | Sono alquanto perplesso.
| pressoché | casi | Il lavoro è pressoché finito.
| non … affatto | en absoluto | Non sono affatto d'accordo.
| tuttora | todavía hoy | Il problema esiste tuttora.
| assai | muy, mucho | È una questione assai complessa.
E: Il progetto è più complesso di quanto immaginassimo. || El proyecto es más complejo de lo que imaginábamos.
E: Quanto più leggo, tanto più capisco. || Cuanto más leo, más entiendo.
X: ✗ "affatto" = "del todo" en afirmativo es ambiguo; con negación significa "en absoluto": "Non è affatto vero".
X: ✗ "più difficile che pensavo" → ✓ "più difficile di quanto pensassi / di quello che pensavo".
`),
  ],
  decks: [
    deck('D1', 'Vestiti e aspetto', vocab(`
i vestiti | (m. pl.) | la ropa | Compro i vestiti online.
il vestito | i vestiti | el vestido; el traje | Per il matrimonio metto un vestito blu.
i pantaloni | (pl.) | el pantalón | Questi pantaloni sono troppo lunghi.
la camicia | le camicie | la camisa | Indossa una camicia bianca.
la gonna | le gonne | la falda | Ha una gonna corta.
il maglione | i maglioni | el jersey | Mettiti il maglione, fa freddo!
la giacca | le giacche | la chaqueta | Ho una giacca di pelle.
il cappotto | i cappotti | el abrigo | D'inverno porto un cappotto pesante.
le scarpe | (f. pl.) | los zapatos | Le mie scarpe sono nuove.
la taglia | le taglie | la talla | Che taglia porta?
il numero | i numeri | el número (de zapato) | Porto il numero 42.
provare | provo | probarse | Posso provare questa giacca?
portare | porto | llevar puesto | Oggi porto i jeans.
costare | costa | costar | Quanto costa?
caro | cara (f.) | caro | Questo negozio è troppo caro.
economico | economica (f.) | barato | Queste scarpe sono economiche.
i saldi | (m. pl.) | las rebajas | I saldi cominciano a gennaio.
il camerino | i camerini | el probador | I camerini sono in fondo.
alto | alta (f.) | alto | Mio fratello è molto alto.
i capelli | (m. pl.) | el pelo | Ha i capelli lunghi e ricci.
elegante | eleganti (pl.) | elegante | Stasera ci vestiamo eleganti.
`),
    ),
  ],
  writings: [
    w('A1', 'Il mio look', '60-80', 'Descrivi come ti vesti per andare al lavoro o all’università e nel fine settimana.', 'Vestiti; colori; preferenze; cosa non ti piace', 'Concordancia y posición del adjetivo; colores invariables'),
    w('A2', 'Il mio migliore amico', '80-110', 'Descrivi il tuo migliore amico o la tua migliore amica e confrontalo/a con te.', 'Aspetto fisico; carattere; cosa fate insieme; differenze', 'Comparativo (più … di / che); bello / buono delante del nombre'),
    w('B1', 'Recensione di un ristorante', '130-160', 'Scrivi una recensione di un ristorante dove hai mangiato di recente per un sito italiano.', 'Ambiente; piatti; servizio e prezzi; voto finale', 'Superlativos (il migliore, buonissimo); comparativos irregulares; adverbios en -mente'),
    w('B2', 'Ritratto di un vecchio amico', '170-200', 'Scrivi il ritratto di un vecchio amico che ti ha segnato, per un concorso letterario.', 'Come vi siete conosciuti; il suo carattere; un aneddoto; cosa ti ha insegnato', 'Adjetivos con cambio de sentido (vecchio amico, grand’uomo); colores compuestos; adverbios'),
  ],
  exercises: `
fix | A1 | Le case sono grandes. | Le case sono grandi. | Clase -e: plural -i. |
cloze | A1 | Gli amici di Paolo sono simpati___ . | ci | simpatico → simpatici. |
fix | A1 | Ho comprato due camicie rose. | Ho comprato due camicie rosa. | rosa es invariable. |
cloze | A2 | Che ___ albero! (bello) | bell' | bello ante vocal: bell'. |
cloze | A2 | Ha dei ___ occhi. (bello) | begli | bello ante vocal en plural: begli. |
cloze | A2 | Roma è più grande ___ Firenze. | di | più … di ante nombre. |
fix | B1 | È il ristorante più migliore della città. | È il ristorante migliore della città. | migliore ya es comparativo. |
cloze | B1 | Parla ___ di me. (mejor, adverbio) | meglio | meglio = adverbio. |
trans | B1 | Forma el adverbio: facile | facilmente | -le pierde la e. |
choice | B2 | "un vecchio amico" significa… | un amigo de hace años | Delante: sentido figurado. | un amigo anciano; un amigo de hace años
fix | B2 | Ha gli occhi verdi chiari. | Ha gli occhi verde chiaro. | Colores compuestos invariables. |
cloze | C1 | Non sono ___ d'accordo. (en absoluto) | affatto | non … affatto. |
fix | C1 | È più difficile che pensavo. | È più difficile di quanto pensassi. ~ È più difficile di quello che pensavo. | Comparación con proposición: di quanto / di quello che. |
`,
})

// =============================================================== Cap. 04
const CAP04 = chapter('Cap04', 'El sistema pronominal completo', 'Pronombres sujeto, átonos, tónicos, combinados, ci y ne, y las partículas pronominales.', {
  sections: [
    sec('A1', 'Pronombres sujeto, essere y avere', 'El pronombre sujeto se omite casi siempre (como en español). El tratamiento de cortesía es Lei con verbo en 3.ª persona.', `
R: io, tu, lui/lei, Lei (usted), noi, voi, loro.
R: Se usan solo para enfatizar o contrastar: "Io lavoro, tu no".
R: essere: sono, sei, è, siamo, siete, sono. avere: ho, hai, ha, abbiamo, avete, hanno.
R: La edad, el hambre, la sed, el frío y el calor van con avere: ho 30 anni, ho fame, ho freddo.
T: essere y avere | Persona | essere | avere
| io | sono | ho
| tu | sei | hai
| lui / lei / Lei | è | ha
| noi | siamo | abbiamo
| voi | siete | avete
| loro | sono | hanno
E: Lei è di Roma? – No, sono di Napoli. || ¿Usted es de Roma? – No, soy de Nápoles.
E: Abbiamo due figli e un cane. || Tenemos dos hijos y un perro.
X: ✗ "Sono 30 anni" → ✓ "Ho 30 anni".
X: ✗ "hanno" sin h → la h es obligatoria en ho, hai, ha, hanno.
`),
    sec('A2', 'Pronombres directos, indirectos y tónicos', 'Los pronombres átonos van delante del verbo conjugado y detrás (unidos) del infinitivo.', `
R: Directos: mi, ti, lo, la, ci, vi, li, le; La (usted).
R: Indirectos: mi, ti, gli (a él), le (a ella), Le (a usted), ci, vi, gli (a ellos, coloquial; loro tras el verbo en registro formal).
R: Posición: delante del verbo conjugado (Lo vedo); unido al infinitivo, gerundio e imperativo de tú (Voglio vederlo / Lo voglio vedere).
R: Tónicos (tras preposición o para enfatizar): me, te, lui, lei, Lei, noi, voi, loro: "Vieni con me?", "Parlo a te, non a lui".
R: Con lo/la + avere se elide: L'ho visto, L'ho vista.
T: Pronombres átonos | Persona | Directo | Indirecto | Tónico
| io | mi | mi | me
| tu | ti | ti | te
| lui | lo | gli | lui
| lei / Lei | la / La | le / Le | lei / Lei
| noi | ci | ci | noi
| voi | vi | vi | voi
| loro | li / le | gli (loro) | loro
E: Conosci Marco? – Sì, lo conosco bene. || ¿Conoces a Marco? – Sí, lo conozco bien.
E: Ho telefonato a Giulia e le ho detto tutto. || He llamado a Giulia y le he contado todo.
X: ✗ "Le ho detto" para un hombre → ✓ "Gli ho detto" (gli = a él).
X: ✗ "Lo voglio vederlo" → ✓ "Lo voglio vedere" o "Voglio vederlo" (no los dos).
X: Verbos con régimen distinto del español: aiutare qualcuno (directo: lo aiuto), telefonare a (indirecto: gli telefono), ascoltare (directo).
`),
    sec('B1', 'Pronombres combinados, ci y ne', 'Cuando coinciden indirecto + directo, el indirecto cambia la i por e (me lo, te la, glielo). ci y ne sustituyen lugares y partes.', `
R: Combinados: me lo/la/li/le/ne, te lo…, glielo/gliela/glieli/gliele/gliene (a él, a ella y a usted), ce lo…, ve lo…: "Te lo dico", "Glielo do".
R: ci = lugar (Ci vado domani) y "a/in + cosa" (Ci penso io = me encargo yo); también en c'è / ci sono.
R: ne = cantidad (Quanti figli hai? – Ne ho due) y "di + cosa" (Che ne pensi?).
R: En tiempos compuestos, con ne el participio concuerda con la cantidad: "Di mele, ne ho mangiate tre".
R: Con infinitivo o imperativo de tú, se unen: "Voglio dirtelo", "Dammelo!", "Vacci!".
T: Combinados | Indirecto | + lo | + la | + li | + le | + ne
| mi | me lo | me la | me li | me le | me ne
| ti | te lo | te la | te li | te le | te ne
| gli / le / Le | glielo | gliela | glieli | gliele | gliene
| ci | ce lo | ce la | ce li | ce le | ce ne
| vi | ve lo | ve la | ve li | ve le | ve ne
E: Il libro? Te lo porto domani. || ¿El libro? Te lo traigo mañana.
E: Hai fratelli? – Sì, ne ho tre. || ¿Tienes hermanos? – Sí, tengo tres.
X: ✗ "Gli lo do" → ✓ "Glielo do".
X: ✗ "Ho tre" (cantidad sin ne) → ✓ "Ne ho tre".
X: ✗ "Mi lo dici?" → ✓ "Me lo dici?".
`),
    sec('B2', 'Pronombres posesivos, demostrativos e indefinidos', 'Para no repetir el sustantivo y para expresar cantidad o identidad indeterminada.', `
R: Posesivos pronombres con artículo: il mio, la tua, i suoi, le nostre: "La mia macchina è rossa, la tua?". Tras essere el artículo es opcional: "Questo libro è mio".
R: Demostrativos: questo/quello como pronombres (Prendo questo, non quello); ciò (esto, eso, culto: Ciò non è vero); quello che / ciò che (lo que).
R: Indefinidos: qualcuno (alguien), qualcosa (algo), ognuno (cada uno), nessuno (nadie), niente/nulla (nada), chiunque (cualquiera), alcuni (algunos), tutto/tutti.
R: Doble negación: si nessuno/niente va detrás del verbo, se usa non: "Non è venuto nessuno"; delante, sin non: "Nessuno è venuto".
T: Indefinidos | Pronombre | Significado | Ejemplo
| qualcuno | alguien | C'è qualcuno?
| nessuno | nadie | Non ho visto nessuno.
| qualcosa | algo | Vuoi qualcosa da bere?
| niente / nulla | nada | Non è successo niente.
| ognuno | cada uno | Ognuno ha le sue idee.
| chiunque | cualquiera | Chiunque può partecipare.
E: Ciò che dici è interessante, ma non sono d'accordo. || Lo que dices es interesante, pero no estoy de acuerdo.
E: La tua idea è migliore della mia. || Tu idea es mejor que la mía.
X: ✗ "Nessuno non è venuto" → ✓ "Nessuno è venuto" o "Non è venuto nessuno".
X: ✗ "Ho visto a nessuno" → sin a: "Non ho visto nessuno".
`),
    sec('C1', 'Pronombres en registro culto y si impersonal', 'egli/esso, la posición de los átonos con modales y el si impersonal y pasivo.', `
R: Registro culto: egli/ella (personas, sujeto), esso/essa (cosas o animales), essi/esse; hoy en el habla se usan lui/lei/loro.
R: Con modales los átonos pueden ir delante o detrás: "Ti devo parlare" = "Devo parlarti"; con ausiliar en pasado cambia el auxiliar según la posición: "Sono dovuto andarci" / "Ci sono dovuto andare" pero "Ho dovuto andarci".
R: si impersonale (verbo en 3.ª sg.): "In Italia si mangia bene". Con verbos reflexivos: ci si: "Ci si alza presto". Adjetivos predicativos en plural: "Quando si è giovani…".
R: si passivante (concuerda con el objeto): "Si vendono case", "Qui si parlano tre lingue".
R: Pronombre loro (indirecto culto) va detrás del verbo: "Ho detto loro la verità" (habla: "Gli ho detto la verità").
T: si impersonal y pasivo | Tipo | Ejemplo
| impersonal | Si lavora troppo.
| reflexivo impersonal | Ci si annoia facilmente.
| predicativo | Quando si è stanchi, si sbaglia.
| pasivo (sg.) | Si affitta appartamento.
| pasivo (pl.) | Si affittano appartamenti.
E: In questo ufficio ci si conosce tutti. || En esta oficina todos nos conocemos.
E: Egli dichiarò di non sapere nulla. || Él declaró no saber nada.
X: ✗ "Si vende case" → ✓ "Si vendono case" (concordancia con case).
X: ✗ "Si si alza presto" → ✓ "Ci si alza presto".
`),
  ],
  decks: [
    deck('D1', 'Famiglia e relazioni', vocab(`
la famiglia | le famiglie | la familia | Ho una famiglia numerosa.
il padre | i padri | el padre | Mio padre si chiama Antonio.
la madre | le madri | la madre | Mia madre fa l'infermiera.
i genitori | (m. pl.) | los padres | I miei genitori vivono a Siviglia.
il fratello | i fratelli | el hermano | Mio fratello è più grande di me.
la sorella | le sorelle | la hermana | Mia sorella ha vent'anni.
il figlio | i figli | el hijo | Il loro figlio è molto simpatico.
la figlia | le figlie | la hija | Hanno una figlia di cinque anni.
il nonno | i nonni | el abuelo | Mio nonno ha ottant'anni.
la nonna | le nonne | la abuela | La nonna cucina benissimo.
lo zio | gli zii | el tío | Mio zio abita a Bari.
la zia | le zie | la tía | Mia zia è molto divertente.
il cugino | la cugina | el primo / la prima | I miei cugini vengono a Natale.
il marito | i mariti | el marido | Suo marito è spagnolo.
la moglie | le mogli | la esposa | Sua moglie lavora a Milano.
sposato | sposata (f.) | casado | È sposato da due anni.
il fidanzato | la fidanzata | el novio / la novia | La mia fidanzata è di Torino.
single | — | soltero | Sono single.
andare d'accordo | vado d'accordo | llevarse bien | Vado d'accordo con mia sorella.
litigare | litigo | discutir, pelearse | I miei fratelli litigano spesso.
l'amicizia (f.) | le amicizie | la amistad | La nostra amicizia dura da vent'anni.
`),
    ),
  ],
  writings: [
    w('A1', 'Il mio migliore amico', '60-80', 'Descrivi la tua famiglia o il tuo migliore amico a un nuovo corrispondente italiano.', 'Chi sono; età e lavoro; carattere; cosa fate insieme', 'essere / avere; pronombres sujeto para contrastar; adjetivos'),
    w('A2', 'Regali di Natale', '80-110', 'Scrivi a un amico: stai preparando i regali di Natale per la famiglia. Cosa regali a chi e perché?', 'Genitori; fratelli; amici; budget', 'Pronombres directos e indirectos (lo, la, gli, le); tónicos'),
    w('B1', 'Oggetti smarriti', '120-150', 'Hai perso lo zaino in treno. Scrivi all’ufficio oggetti smarriti per descriverlo e spiegare cosa c’era dentro.', 'Circostanze; descrizione dello zaino; contenuto; richiesta', 'Pronombres combinados (glielo, me lo); ci y ne'),
    w('B2', 'Convivenza tra coinquilini', '170-200', 'Scrivi un’e-mail al tuo coinquilino per risolvere un conflitto (pulizie, rumore, spese) in modo costruttivo.', 'Il problema; i tuoi sentimenti; cosa fa ognuno; proposte', 'Pronombres posesivos e indefinidos (ognuno, nessuno); ciò che; si impersonal'),
  ],
  exercises: `
fix | A1 | Sono 30 anni. | Ho 30 anni. | La edad va con avere. |
cloze | A1 | Noi ___ di Valencia. (ser) | siamo | essere: noi siamo. |
cloze | A2 | Conosci Marco? – Sì, ___ conosco. | lo | Directo masculino: lo. |
cloze | A2 | Ho telefonato a Paolo e ___ ho detto tutto. | gli | Indirecto masculino: gli. |
fix | A2 | Ho visto Giulia e le ho salutato. | Ho visto Giulia e l'ho salutata. | salutare es directo: la (l'ho salutata). |
cloze | B1 | Il libro? ___ ___ porto domani. (a ti, lo) | Te lo | ti + lo = te lo. |
cloze | B1 | Hai fratelli? – Sì, ___ ho tre. | ne | ne con cantidades. |
fix | B1 | Gli lo do domani. | Glielo do domani. | gli + lo = glielo. |
trans | B1 | Imperativo con pronombres: Da' il libro a me! | Dammelo! | Imperativo tú + me + lo. |
fix | B2 | Nessuno non è venuto. | Nessuno è venuto. ~ Non è venuto nessuno. | Delante del verbo, nessuno sin non. |
cloze | B2 | ___ che dici è vero. (lo que, culto) | Ciò | ciò che = lo que. |
fix | C1 | Si vende appartamenti. | Si vendono appartamenti. | si passivante concuerda. |
fix | C1 | Si si alza presto in campagna. | Ci si alza presto in campagna. | Reflexivo impersonal: ci si. |
`,
})

// =============================================================== Cap. 05
const CAP05 = chapter('Cap05', 'Preposiciones y régimen preposicional', 'Preposiciones simples y articuladas, lugar y tiempo, y verbos con preposición fija.', {
  sections: [
    sec('A1', 'Preposiciones simples', 'Las nueve preposiciones simples: di, a, da, in, con, su, per, tra, fra.', `
R: di: posesión y origen (il libro di Marco, sono di Roma); a: ciudades y dirección (abito a Milano, vado a casa); in: países, regiones, medios (in Italia, in treno).
R: da: procedencia (vengo da Napoli), en casa de (vado da Luca), desde (lavoro da due anni).
R: con (con), su (sobre), per (para, por), tra/fra (entre, dentro de: fra due giorni).
R: Medios de transporte con in (in macchina, in bici, in aereo) salvo a piedi (a piedi).
T: Preposiciones simples | Preposición | Uso | Ejemplo
| di | posesión, origen | Sono di Valencia.
| a | ciudad, dirección | Vado a Roma.
| da | procedencia, persona | Vado dal medico.
| in | país, transporte | Vado in Spagna in aereo.
| per | finalidad, duración | Studio per l'esame.
| tra / fra | entre, dentro de | Arrivo fra un'ora.
E: Stasera vado da Laura in bici. || Esta noche voy a casa de Laura en bici.
E: Sono di Valencia ma abito a Bologna. || Soy de Valencia pero vivo en Bolonia.
X: ✗ "Vado a la casa di Laura" → ✓ "Vado da Laura".
X: ✗ "Abito in Roma" → ✓ "Abito a Roma" (ciudades con a).
`),
    sec('A2', 'Preposiciones articuladas, lugar y tiempo', 'di, a, da, in, su se unen al artículo. Para el tiempo, fa, da, fra/tra y per son claves.', `
R: Articuladas: di → del, dello, dell', della, dei, degli, delle; a → al, allo, all', alla, ai, agli, alle; da → dal…; in → nel, nello, nell', nella, nei, negli, nelle; su → sul…
R: Lugar con artículo cuando el nombre lleva adjetivo o es concreto: in banca / nella banca vicino a casa; al mare, in montagna, al cinema, a teatro, in centro, in ufficio.
R: Tiempo: fa (hace, detrás: due anni fa), da (desde hace, con presente: studio l'italiano da tre mesi), fra/tra (dentro de: fra una settimana), per (durante: ho lavorato per due ore), in (en, tiempo empleado: l'ho fatto in un'ora).
T: Preposiciones articuladas | | il | lo | l' | la | i | gli | le
| di | del | dello | dell' | della | dei | degli | delle
| a | al | allo | all' | alla | ai | agli | alle
| da | dal | dallo | dall' | dalla | dai | dagli | dalle
| in | nel | nello | nell' | nella | nei | negli | nelle
| su | sul | sullo | sull' | sulla | sui | sugli | sulle
E: Il libro è sul tavolo, nella stanza dei bambini. || El libro está sobre la mesa, en la habitación de los niños.
E: Sono arrivato a Roma due anni fa e studio l'italiano da sei mesi. || Llegué a Roma hace dos años y estudio italiano desde hace seis meses.
X: ✗ "in il centro" → ✓ "in centro" / "nel centro storico".
X: ✗ "da due anni fa" → ✓ "due anni fa" (pasado) o "da due anni" (sigue).
`),
    sec('B1', 'Verbos y adjetivos + a / di + infinitivo; valores de da', 'Muchos verbos introducen el infinitivo con a o con di. da tiene usos propios: finalidad, característica y causa.', `
R: Sin preposición: volere, potere, dovere, sapere, piacere, preferire, desiderare.
R: + a: cominciare a, continuare a, imparare a, riuscire a, aiutare qualcuno a, provare a (intentar), andare/venire a + inf.
R: + di: decidere di, finire di, smettere di, cercare di (intentar), dimenticare di, sperare di, pensare di (tener intención), avere paura/bisogno/voglia di.
R: da + nombre/infinitivo = finalidad o característica: macchina da corsa, occhiali da sole, qualcosa da bere, una casa da vendere; da = como (de niño): da bambino.
T: Régimen del infinitivo | Ø | a | di
| volere, potere, dovere | cominciare a | decidere di
| sapere, preferire | riuscire a | cercare di
| piacere | imparare a | smettere di
| desiderare | aiutare a | sperare di
E: Ho deciso di imparare a suonare la chitarra. || He decidido aprender a tocar la guitarra.
E: Da bambino passavo l'estate dai nonni. || De niño pasaba el verano en casa de los abuelos.
X: ✗ "Ho deciso imparare" → ✓ "Ho deciso di imparare".
X: ✗ "Cerco a capire" → ✓ "Cerco di capire".
X: ✗ "una tazza di caffè" (llena) ✓ / "una tazza da caffè" (para café) ✓: cambia el sentido.
`),
    sec('B2', 'Regímenes distintos del español y locuciones', 'Verbos cuya preposición no coincide con la española y locuciones prepositivas frecuentes.', `
R: Régimen distinto: pensare a (pensar en), innamorarsi di (enamorarse de), sposarsi con (casarse con), dipendere da (depender de), accorgersi di (darse cuenta de), fidarsi di (fiarse de), entrare in (entrar en), salire su (subir a), sognare (di) (soñar con), interessarsi di/a.
R: Sin preposición en italiano: aspettare qualcuno (esperar a), cercare qualcosa (buscar), ascoltare, guardare, chiedere qualcosa a qualcuno.
R: Locuciones: a causa di, grazie a, invece di, insieme a/con, a proposito di, nonostante (+ nombre), prima di + inf., dopo + inf. compuesto (dopo aver mangiato).
T: Régimen contrastivo | Italiano | Español
| pensare a qualcuno | pensar en alguien
| sognare (di) | soñar con
| sposarsi con | casarse con
| accorgersi di | darse cuenta de
| aspettare qualcuno | esperar a alguien
| salire sul treno | subir al tren
E: Non mi sono accorto dell'errore. || No me di cuenta del error.
E: Invece di lamentarti, cerca una soluzione. || En lugar de quejarte, busca una solución.
X: ✗ "Penso in te" → ✓ "Penso a te".
X: ✗ "Aspetto a mia sorella" → ✓ "Aspetto mia sorella".
X: ✗ "Dopo mangiare" → ✓ "Dopo aver mangiato" (infinitivo compuesto).
`),
    sec('C1', 'Preposiciones y locuciones cultas', 'Preposiciones del registro administrativo, jurídico y académico.', `
R: mediante, tramite (mediante), in virtù di (en virtud de), a prescindere da (independientemente de), alla luce di (a la luz de), in seno a (en el seno de), in merito a (con respecto a), in vista di (con vistas a), a fronte di (ante, frente a), a scapito di (en detrimento de), al cospetto di (en presencia de).
R: Preposiciones temporales cultas: entro (antes de, dentro de un plazo: entro venerdì), oltre (más allá de), durante, nel corso di.
R: da + infinitivo con valor de necesidad: "lavoro da fare", "un problema da risolvere".
T: Registro culto | Locución | Significado | Ejemplo
| alla luce di | a la luz de | Alla luce dei dati, …
| a prescindere da | independientemente de | a prescindere dai costi
| in merito a | con respecto a | In merito alla Sua richiesta, …
| a scapito di | en detrimento de | a scapito della qualità
| entro | antes de (plazo) | entro il 30 giugno
E: In merito alla Sua richiesta, La informiamo che la pratica è in corso. || Con respecto a su solicitud, le informamos de que el expediente está en trámite.
E: Alla luce dei risultati, il progetto verrà rinnovato. || A la luz de los resultados, el proyecto se renovará.
X: ✗ "entro di venerdì" → ✓ "entro venerdì".
X: "tramite" se usa con medios y personas intermediarias; no para causa ("a causa di").
`),
  ],
  decks: [
    deck('D1', 'Città e orientamento', vocab(`
la città | le città | la ciudad | Bologna è una città universitaria.
il quartiere | i quartieri | el barrio | Abito in un quartiere tranquillo.
la via | le vie | la calle | Abito in via Garibaldi.
la piazza | le piazze | la plaza | Ci vediamo in piazza alle otto.
la stazione | le stazioni | la estación | La stazione è a dieci minuti a piedi.
la fermata | le fermate | la parada | La fermata dell'autobus è davanti alla banca.
il semaforo | i semafori | el semáforo | Al semaforo gira a destra.
l'incrocio (m.) | gli incroci | el cruce | All'incrocio vai dritto.
girare | giro | girar | Gira a sinistra dopo il ponte.
dritto | — | recto | Vada sempre dritto.
a destra | — | a la derecha | Il museo è a destra.
a sinistra | — | a la izquierda | La farmacia è a sinistra.
vicino a | — | cerca de | Abito vicino al mare.
lontano da | — | lejos de | Lo stadio è lontano dal centro.
di fronte a | — | enfrente de | La banca è di fronte alla chiesa.
accanto a | — | al lado de | Il bar è accanto al cinema.
il ponte | i ponti | el puente | A Venezia ci sono tanti ponti.
il municipio | i municipi | el ayuntamiento | Il municipio è in piazza.
il centro storico | i centri storici | el casco antiguo | Il centro storico è chiuso al traffico.
perdersi | mi perdo | perderse | Mi sono perso nei vicoli.
la mappa | le mappe | el mapa | Hai una mappa della città?
`),
    ),
  ],
  writings: [
    w('A1', 'Il mio quartiere', '60-80', 'Descrivi il tuo quartiere a un amico che verrà a vivere vicino a te: cosa c’è e dove si trova.', 'Negozi; trasporti; luoghi per il tempo libero; cosa manca', 'Preposiciones simples y articuladas (vicino a, di fronte al); c’è / ci sono'),
    w('A2', 'Da quanto tempo…', '80-110', 'Racconta da quanto tempo vivi nella tua città, cosa hai fatto un anno fa e cosa farai fra sei mesi.', 'Arrivo; cambiamenti; attività; progetti', 'fa / da / fra / per; preposiciones articuladas'),
    w('B1', 'I miei buoni propositi', '120-150', 'Scrivi i tuoi buoni propositi per l’anno nuovo: cosa hai deciso di fare, di smettere e di imparare.', 'Salute; studio; relazioni; tempo libero', 'Verbos + a / di + infinitivo; da con valor de finalidad'),
    w('B2', 'Reclamo a una compagnia aerea', '170-200', 'Il tuo volo è stato cancellato e la compagnia non vuole rimborsarti. Scrivi un reclamo formale.', 'I fatti; le conseguenze; i tuoi diritti; la richiesta', 'Locuciones (a causa di, invece di, nonostante); regímenes verbales; registro formal'),
    w('C1', 'Relazione per la direzione', '220-260', 'Scrivi una relazione per la direzione sull’introduzione dello smart working, alla luce della normativa e delle esperienze di altre aziende.', 'Contesto; quadro normativo; esperienze comparabili; raccomandazioni', 'Preposiciones cultas (alla luce di, in merito a, a prescindere da); nominalización; connettivi colti'),
  ],
  exercises: `
cloze | A1 | Abito ___ Roma. | a | Ciudades con a. |
cloze | A1 | Vado ___ Spagna ___ aereo. | in in | Países y transporte con in. |
fix | A1 | Stasera vado a la casa di Laura. | Stasera vado da Laura. | da + persona = a casa de. |
cloze | A2 | Il libro è ___ tavolo. (su + il) | sul | su + il = sul. |
cloze | A2 | Sono arrivato due anni ___ . | fa | fa = hace (detrás). |
cloze | A2 | Studio l'italiano ___ sei mesi. (desde hace) | da | da + presente. |
cloze | A2 | Arrivo ___ un'ora. (dentro de) | fra ~ tra | fra/tra = dentro de. |
cloze | B1 | Ho deciso ___ imparare il piano. | di | decidere di. |
cloze | B1 | Sono riuscito ___ trovare lavoro. | a | riuscire a. |
fix | B1 | Cerco a capire. | Cerco di capire. | cercare di = intentar. |
fix | B2 | Penso in te. | Penso a te. | pensare a. |
fix | B2 | Aspetto a mia sorella. | Aspetto mia sorella. | aspettare + directo. |
fix | B2 | Dopo mangiare usciamo. | Dopo aver mangiato usciamo. | dopo + infinitivo compuesto. |
cloze | C1 | ___ luce dei dati, il progetto continua. | Alla | alla luce di. |
fix | C1 | Consegna il lavoro entro di venerdì. | Consegna il lavoro entro venerdì. | entro sin di. |
`,
})

// =============================================================== Cap. 06
const CAP06 = chapter('Cap06', 'El verbo I: presente, imperativo, modales y perífrasis', 'Conjugar el presente regular e irregular, dar órdenes en tú y en Lei, y usar las perífrasis más frecuentes.', {
  sections: [
    sec('A1', 'Presente de los verbos regulares', 'Tres conjugaciones: -are, -ere, -ire. Algunos verbos en -ire añaden -isc- en las formas acentuadas en la raíz.', `
R: -are: -o, -i, -a, -iamo, -ate, -ano (parlo, parli, parla, parliamo, parlate, parlano).
R: -ere: -o, -i, -e, -iamo, -ete, -ono (scrivo, scrivi, scrive, scriviamo, scrivete, scrivono).
R: -ire: -o, -i, -e, -iamo, -ite, -ono (dormo); con -isc- en io, tu, lui, loro: finire → finisco, finisci, finisce, finiamo, finite, finiscono (también capire, preferire, pulire, spedire).
R: -care/-gare añaden h ante i: cerco, cerchi, cerchiamo; -iare no duplican la i: mangio, mangi.
R: El acento de la 3.ª plural cae en la raíz: PARlano, SCRIvono, FInisco.
T: Presente regular | Persona | parlare | scrivere | dormire | finire
| io | parlo | scrivo | dormo | finisco
| tu | parli | scrivi | dormi | finisci
| lui / lei | parla | scrive | dorme | finisce
| noi | parliamo | scriviamo | dormiamo | finiamo
| voi | parlate | scrivete | dormite | finite
| loro | parlano | scrivono | dormono | finiscono
E: La mattina lavoro in ufficio e il pomeriggio studio. || Por la mañana trabajo en la oficina y por la tarde estudio.
E: Finisco di lavorare alle sei. || Termino de trabajar a las seis.
X: ✗ "parlano" con acento en la a final: el acento va en PAR-.
X: ✗ "io capo" → ✓ "io capisco" (-isc-).
X: ✗ "tu cerci" → ✓ "tu cerchi".
`),
    sec('A2', 'Irregulares esenciales y verbos reflexivos', 'Los verbos más usados son irregulares. Los reflexivos llevan el pronombre delante del verbo conjugado.', `
R: andare: vado, vai, va, andiamo, andate, vanno. fare: faccio, fai, fa, facciamo, fate, fanno. venire: vengo, vieni, viene, veniamo, venite, vengono. stare: sto, stai, sta, stiamo, state, stanno.
R: volere: voglio, vuoi, vuole, vogliamo, volete, vogliono. potere: posso, puoi, può, possiamo, potete, possono. dovere: devo, devi, deve, dobbiamo, dovete, devono.
R: uscire: esco, esci, esce, usciamo, uscite, escono. dire: dico, dici, dice, diciamo, dite, dicono. bere: bevo. sapere: so, sai, sa, sappiamo, sapete, sanno.
R: Reflexivos: mi alzo, ti alzi, si alza, ci alziamo, vi alzate, si alzano; con modal: "Mi devo alzare" = "Devo alzarmi".
T: Irregulares | Persona | andare | fare | venire | volere | potere | uscire
| io | vado | faccio | vengo | voglio | posso | esco
| tu | vai | fai | vieni | vuoi | puoi | esci
| lui / lei | va | fa | viene | vuole | può | esce
| noi | andiamo | facciamo | veniamo | vogliamo | possiamo | usciamo
| voi | andate | fate | venite | volete | potete | uscite
| loro | vanno | fanno | vengono | vogliono | possono | escono
E: Stasera esco con gli amici: andiamo al cinema. || Esta noche salgo con los amigos: vamos al cine.
E: Mi alzo alle sette e mi faccio la doccia. || Me levanto a las siete y me ducho.
X: ✗ "io voglo" → ✓ "io voglio".
X: ✗ "Alzo alle sette" → ✓ "Mi alzo alle sette".
X: stare se usa para "estar" de estado de salud (Come stai?) y en perífrasis; essere para ubicación (Dove sei?).
`),
    sec('B1', 'Imperativo (tú, noi, voi y Lei)', 'El imperativo de tú en -are acaba en -a; el negativo de tú es non + infinitivo. Lei usa las formas del congiuntivo.', `
R: tu: -are → -a (parla!), -ere/-ire → -i (scrivi!, senti!); noi y voi = presente (andiamo!, finite!).
R: Negativo tú: non + infinitivo (Non parlare!); resto: non + forma (Non fate rumore!).
R: Lei (cortesía): parli, scriva, senta, finisca; irregulares: vada, faccia, venga, stia, dica, abbia, sia.
R: Irregulares en tú: va'/vai, fa'/fai, da'/dai, sta'/stai, di' (dire), sii (essere), abbi (avere).
R: Pronombres: detrás y unidos con tú/noi/voi (Dimmi!, Fallo!, Andiamoci!); con da', fa', di', sta', va' se duplica la consonante (dammi, fammi, dillo, vacci) salvo con gli (dagli); delante con Lei (Mi dica!, Lo faccia!).
T: Imperativo | | parlare | prendere | sentire | andare
| tu | parla | prendi | senti | va' / vai
| Lei | parli | prenda | senta | vada
| noi | parliamo | prendiamo | sentiamo | andiamo
| voi | parlate | prendete | sentite | andate
E: Senta, mi scusi, mi può dire dov'è la stazione? || Oiga, perdone, ¿me puede decir dónde está la estación?
E: Dimmi la verità e non preoccuparti! || ¡Dime la verdad y no te preocupes!
X: ✗ "Non parla!" (tú) → ✓ "Non parlare!".
X: ✗ "Dime" → ✓ "Dimmi" (di' + mi).
X: ✗ "Mi dici, signora?" (tú) → ✓ "Mi dica, signora".
`),
    sec('B1', 'Perífrasis: stare + gerundio, stare per, andare a', 'Perífrasis para la acción en curso, la inminencia y la intención.', `
R: stare + gerundio (acción en curso): sto lavorando, stavo dormendo. Gerundio: -are → -ando, -ere/-ire → -endo; irregulares: fare → facendo, dire → dicendo, bere → bevendo.
R: stare per + infinitivo (a punto de): "Il treno sta per partire".
R: andare a + infinitivo (ir a hacer, desplazamiento): "Vado a fare la spesa". No es futuro próximo como en español: para el futuro se usa el presente o el futuro.
R: continuare a, smettere di, cominciare a, mettersi a + infinitivo.
T: Perífrasis | Perífrasis | Valor | Ejemplo
| stare + gerundio | en curso | Sto cucinando.
| stare per + inf. | inminencia | Stiamo per uscire.
| andare a + inf. | desplazamiento | Vado a prendere il pane.
| mettersi a + inf. | comienzo brusco | Si è messo a piangere.
E: Non posso parlare, sto guidando. || No puedo hablar, estoy conduciendo.
E: Sbrigati, il film sta per cominciare! || Date prisa, ¡la película está a punto de empezar!
X: ✗ "Domani vado a studiare" para "mañana voy a estudiar" (futuro) → mejor "Domani studio".
X: ✗ "Sto essendo" → no existe con essere/stare.
`),
    sec('B2', 'Modales en tiempos compuestos, fare y lasciare + infinitivo', 'El auxiliar del modal lo decide el verbo que le sigue. fare + infinitivo es el causativo.', `
R: Modal + infinitivo en pasado: auxiliar del infinitivo: "Ho dovuto lavorare" (lavorare → avere), "Sono dovuto partire" (partire → essere); en el habla se acepta siempre avere.
R: Con pronombre delante, auxiliar del infinitivo; detrás, avere: "Ci sono dovuto andare" / "Ho dovuto andarci".
R: fare + infinitivo (causativo): "Faccio riparare la macchina"; con pronombre: "La faccio riparare"; el agente con a o da: "Faccio leggere il testo agli studenti".
R: farsi + infinitivo: "Mi sono fatto tagliare i capelli".
R: lasciare + infinitivo (permitir): "Lasciami parlare!", "Non lo lasciano uscire".
T: Causativo | Estructura | Ejemplo | Significado
| fare + inf. | Faccio pulire la casa. | mando limpiar
| farsi + inf. | Si è fatta aiutare. | se hizo ayudar
| lasciare + inf. | Lascia stare! | ¡déjalo estar!
| fare + inf. + a | L'ho fatto vedere al medico. | se lo enseñé al médico
E: Sono dovuta tornare a casa presto. || Tuve que volver a casa pronto.
E: Mi sono fatto spiegare la grammatica da un amico. || Hice que un amigo me explicara la gramática.
X: ✗ "Ho fatto riparare la macchina da me" (yo mismo) → si la reparas tú: "Ho riparato la macchina".
X: ✗ "Lasciami a parlare" → ✓ "Lasciami parlare".
`),
    sec('C1', 'Verbos con doble auxiliar, sobreabundantes y defectivos', 'Matices del verbo italiano propios del uso culto y del examen C1.', `
R: Doble auxiliar según transitividad: correre (Ho corso la maratona / Sono corso a casa), salire, scendere, cominciare, finire, passare, vivere ("Ho vissuto bene" / "È vissuto a Roma").
R: Verbos meteorológicos: essere o avere indistintamente (È piovuto / Ha piovuto).
R: Sobreabundantes (dos conjugaciones con significado distinto o igual): arrossare (enrojecer algo) / arrossire (ruborizarse); imbiancare (pintar de blanco) / imbianchire (encanecer); compiere / compire.
R: Defectivos: solere (soler: suole, solevo; no tiene futuro), vigere (estar vigente: vige), urgere (urge).
T: Doble auxiliar | Verbo | con avere (transitivo) | con essere (intransitivo)
| correre | Ho corso 10 km. | Sono corso dal medico.
| salire | Ho salito le scale. | Sono salito sul treno.
| cominciare | Ho cominciato il libro. | Il film è cominciato.
| finire | Ho finito il lavoro. | La lezione è finita.
| vivere | Ha vissuto una vita felice. | È vissuto in Francia.
E: Il concerto è cominciato in ritardo, ma abbiamo finito la serata in allegria. || El concierto empezó tarde, pero terminamos la noche con alegría.
E: Come si suol dire, chi va piano va sano e va lontano. || Como suele decirse, quien va despacio llega lejos.
X: ✗ "Ho cominciato tardi" para "el curso empezó tarde" → ✓ "Il corso è cominciato tardi".
X: solere es culto: en el habla "di solito": "Di solito ceno alle nove".
`),
  ],
  decks: [
    deck('D1', 'Routine quotidiana', vocab(`
svegliarsi | mi sveglio | despertarse | Mi sveglio alle sette.
alzarsi | mi alzo | levantarse | La domenica mi alzo tardi.
farsi la doccia | mi faccio la doccia | ducharse | Mi faccio la doccia la mattina.
vestirsi | mi vesto | vestirse | Si veste in fretta.
fare colazione | faccio colazione | desayunar | Facciamo colazione al bar.
lavorare | lavoro | trabajar | Lavoro in un'azienda informatica.
cominciare | comincio | empezar | La lezione comincia alle dieci.
finire | finisco | terminar | Finisco di lavorare alle sei.
pranzare | pranzo | comer (al mediodía) | Pranzo alla mensa.
tornare | torno | volver | Torno a casa verso le sette.
fare la spesa | faccio la spesa | hacer la compra | Faccio la spesa il sabato.
cucinare | cucino | cocinar | Mio marito cucina benissimo.
guardare | guardo | mirar, ver | La sera guardo una serie.
riposarsi | mi riposo | descansar | Nel fine settimana mi riposo.
andare a letto | vado a letto | acostarse | Vado a letto verso mezzanotte.
sempre | — | siempre | Prendo sempre l'autobus.
spesso | — | a menudo | Andiamo spesso al cinema.
qualche volta | — | a veces | Qualche volta lavoro da casa.
non … mai | — | nunca | Non bevo mai caffè la sera.
prima | — | primero, antes | Prima faccio la doccia.
poi | — | luego, después | Poi faccio colazione.
`),
    ),
  ],
  writings: [
    w('A1', 'La mia settimana tipo', '70-100', 'Descrivi la tua settimana tipo in un’e-mail a un corrispondente italiano: mattina, pomeriggio, sera e fine settimana.', 'La mattina; il pomeriggio; la sera; il fine settimana', 'Presente regular e irregular; reflexivos; frecuencia (sempre, spesso, non … mai)'),
    w('B1', 'Istruzioni per la casa', '120-150', 'Un amico italiano starà a casa tua mentre sei in vacanza. Scrivigli tutte le istruzioni.', 'Le chiavi; piante e animali; elettrodomestici; in caso di problemi', 'Imperativo con pronombres (dammi, fallo); negativo con infinitivo; stare per / stare + gerundio'),
    w('B1', 'Lettera formale a un albergo', '120-150', 'Scrivi a un albergo per chiedere informazioni e fare alcune richieste per il tuo soggiorno.', 'Date e camera; servizi; richieste speciali; ringraziamenti', 'Imperativo de Lei (mi faccia sapere); cortesía; preposiciones'),
    w('B2', 'Un trasloco complicato', '170-200', 'Racconta a un amico il tuo trasloco: cosa hai fatto da solo, cosa hai fatto fare e cosa hai dovuto rimandare.', 'Organizzazione; problemi; aiuti; risultato', 'fare / farsi + infinitivo; modales en tiempos compuestos; lasciare + infinitivo'),
  ],
  exercises: `
cloze | A1 | Noi ___ (parlare) italiano. | parliamo | -are: noi parliamo. |
cloze | A1 | Io ___ (capire) poco. | capisco | -isc-: capisco. |
cloze | A1 | Tu ___ (cercare) lavoro? | cerchi | -care: cerchi. |
cloze | A2 | Loro ___ (andare) al mare. | vanno | andare: vanno. |
cloze | A2 | Io ___ (uscire) alle otto. | esco | uscire: esco. |
fix | A2 | Alzo alle sette. | Mi alzo alle sette. | Reflexivo: mi alzo. |
fix | B1 | Non parla così forte! (a un amigo) | Non parlare così forte! | Negativo de tú: non + infinitivo. |
cloze | B1 | ___ la verità! (di' + mi) | Dimmi | di' + mi = dimmi. |
cloze | B1 | Signora, mi ___ (dire), prego. | dica | Imperativo de Lei. |
trans | B1 | Acción en curso: Lavoro. | Sto lavorando. | stare + gerundio. |
cloze | B1 | Il treno ___ per partire. | sta | stare per + inf. |
cloze | B2 | Sono ___ partire presto. (tener que, pasado) | dovuto ~ dovuta | partire → essere: sono dovuto/a partire. |
trans | B2 | Causativo: Un meccanico ripara la mia macchina (lo encargo yo). | Faccio riparare la macchina. | fare + infinitivo. |
fix | C1 | Il film ha cominciato tardi. | Il film è cominciato tardi. | Intransitivo: essere. |
choice | C1 | "Ho corso la maratona" / "Sono corso a casa": | ambas correctas | correre: avere (transitivo) / essere (desplazamiento). | solo la primera; solo la segunda; ambas correctas
`,
})

// =============================================================== Cap. 07
const CAP07 = chapter('Cap07', 'El verbo II: tiempos del pasado y del futuro', 'Contar en pasado eligiendo passato prossimo, imperfetto o trapassato, y hablar del futuro y de probabilidades.', {
  sections: [
    sec('A1', 'Primer passato prossimo', 'El passato prossimo se forma con avere o essere + participio. Con él se cuenta casi todo el pasado en el italiano hablado.', `
R: Participios regulares: -are → -ato, -ere → -uto, -ire → -ito (parlato, avuto, dormito).
R: Irregulares frecuentes: fare → fatto, essere → stato, prendere → preso, vedere → visto, mettere → messo, scrivere → scritto, leggere → letto, dire → detto, aprire → aperto, venire → venuto.
R: essere con verbos de movimiento y cambio (andare, venire, partire, arrivare, uscire, tornare, restare, nascere) y con los reflexivos; avere con los demás.
T: Passato prossimo básico | Verbo | Pasado
| mangiare | ho mangiato
| fare | ho fatto
| andare | sono andato / andata
| tornare | sono tornato / tornata
| alzarsi | mi sono alzato / alzata
E: Ieri sono andato al cinema e ho visto un film bellissimo. || Ayer fui al cine y vi una película preciosa.
E: Stamattina mi sono alzata presto. || Esta mañana me he levantado pronto.
X: ✗ "Ho andato" → ✓ "Sono andato".
X: ✗ "Ho fato" → ✓ "Ho fatto".
`),
    sec('A2', 'Passato prossimo: auxiliar y concordancia', 'Con essere el participio concuerda con el sujeto. Con avere concuerda solo con los pronombres directos lo, la, li, le colocados delante.', `
R: essere: concordancia con el sujeto: Marco è partito, Giulia è partita, i ragazzi sono partiti, le ragazze sono partite.
R: avere: participio invariable (Giulia ha mangiato), salvo con lo/la/li/le delante: "La torta? L'ho mangiata", "I libri? Li ho letti".
R: Con ne: concordancia con la cantidad: "Di caffè, ne ho bevuti tre".
R: Verbos con essere que en español no llevan "ser": piacere (mi è piaciuto), costare (è costato), durare, succedere, bastare, sembrare.
T: Concordancia | Frase | Participio | Por qué
| Lucia è arrivata. | -a | essere: con el sujeto
| Abbiamo comprato le mele. | invariable | avere, objeto detrás
| Le mele? Le abbiamo comprate. | -e | pronombre le delante
| Il film mi è piaciuto. | -o | piacere con essere
E: Le vacanze sono state bellissime: ci siamo divertiti tanto. || Las vacaciones fueron preciosas: nos divertimos mucho.
E: La pizza? L'ho già ordinata. || ¿La pizza? Ya la he pedido.
X: ✗ "Il film mi ha piaciuto" → ✓ "Il film mi è piaciuto".
X: ✗ "Maria è arrivato" → ✓ "Maria è arrivata".
`),
    sec('A2', 'Imperfetto', 'El imperfetto describe el decorado, las costumbres y las acciones en curso del pasado.', `
R: Formación regular: -avo, -avi, -ava, -avamo, -avate, -avano (parlavo); -evo (scrivevo); -ivo (dormivo).
R: Irregulares: essere (ero, eri, era, eravamo, eravate, erano), fare (facevo), dire (dicevo), bere (bevevo), tradurre (traducevo).
R: Usos: descripciones (Era una bella giornata), costumbres (Da bambino giocavo a calcio), acciones simultáneas o en curso (Mentre cucinavo, ascoltavo la radio).
T: Imperfetto | Persona | parlare | scrivere | dormire | essere
| io | parlavo | scrivevo | dormivo | ero
| tu | parlavi | scrivevi | dormivi | eri
| lui / lei | parlava | scriveva | dormiva | era
| noi | parlavamo | scrivevamo | dormivamo | eravamo
| voi | parlavate | scrivevate | dormivate | eravate
| loro | parlavano | scrivevano | dormivano | erano
E: Da piccola passavo l'estate dai nonni in Sicilia. || De pequeña pasaba los veranos en casa de mis abuelos en Sicilia.
E: Mentre aspettavo il treno, leggevo il giornale. || Mientras esperaba el tren, leía el periódico.
X: ✗ "Quando ero piccolo, ho giocato sempre a calcio" (costumbre) → ✓ "giocavo sempre".
X: Acento: parLAvano (no parlaVAno).
`),
    sec('B1', 'Contraste passato prossimo / imperfetto y trapassato prossimo', 'El passato prossimo hace avanzar la historia; el imperfetto la describe; el trapassato cuenta lo anterior.', `
R: Passato prossimo: acciones puntuales, sucesivas o con duración cerrada (Ho vissuto tre anni a Roma).
R: Imperfetto: descripción, costumbre, acción en curso interrumpida: "Dormivo quando è squillato il telefono".
R: Trapassato prossimo: imperfetto de avere/essere + participio = anterior a otro pasado: "Quando sono arrivato, il film era già cominciato".
R: Verbos que cambian de sentido: sapevo (sabía) / ho saputo (me enteré); conoscevo (conocía) / ho conosciuto (conocí); dovevo (tenía que, quizá no lo hice) / ho dovuto (tuve que, y lo hice).
T: Contraste | Uso | Tiempo | Ejemplo
| decorado | imperfetto | Pioveva e faceva freddo.
| acción puntual | passato prossimo | All'improvviso è entrato un uomo.
| anterioridad | trapassato prossimo | Avevo già cenato.
| costumbre | imperfetto | Ogni estate andavamo al mare.
E: Ieri sera ero stanco perché avevo lavorato tutto il giorno, così sono andato a letto presto. || Anoche estaba cansado porque había trabajado todo el día, así que me acosté pronto.
E: Ho conosciuto Marta a una festa: non conoscevo nessuno. || Conocí a Marta en una fiesta: no conocía a nadie.
X: ✗ "Ieri ho fatto bel tempo" → ✓ "Ieri faceva bel tempo" (descripción).
X: ✗ "Quando sono arrivato, il film ha già cominciato" → ✓ "era già cominciato".
`),
    sec('B1', 'Futuro semplice y futuro anteriore', 'El futuro expresa planes, predicciones y, muy a menudo, suposiciones en el presente.', `
R: Formación: -are/-ere → -erò, -erai, -erà, -eremo, -erete, -eranno (parlerò, scriverò); -ire → -irò (dormirò).
R: Irregulares: essere → sarò, avere → avrò, andare → andrò, fare → farò, venire → verrò, volere → vorrò, potere → potrò, dovere → dovrò, vedere → vedrò, sapere → saprò, bere → berrò, stare → starò.
R: Futuro de probabilidad: "Saranno le otto" (serán las ocho), "Dove sarà Marco? – Sarà in ufficio".
R: Futuro anteriore: futuro de avere/essere + participio (anterior a otro futuro o probabilidad en el pasado): "Quando avrai finito, ti chiamo", "Avrà perso il treno".
R: quando / appena + futuro (como en francés, no como en español): "Quando arriverò a Roma, ti scriverò".
T: Futuros irregulares | Infinitivo | Futuro | Ejemplo
| essere | sarò | Sarò a casa alle otto.
| avere | avrò | Avrai tempo domani?
| andare | andrò | Andremo in Sardegna.
| fare | farò | Farà caldo.
| venire | verrò | Verranno anche loro.
| vedere | vedrò | Vedremo!
E: Appena avrò finito l'università, andrò a lavorare all'estero. || En cuanto termine la universidad, me iré a trabajar al extranjero.
E: Non risponde: sarà già uscita. || No contesta: ya habrá salido.
X: ✗ "Quando arrivo a Roma, ti scriverò" (aceptable en el habla) → estándar: "Quando arriverò".
X: ✗ "Farò" con acento olvidado: el acento gráfico es obligatorio (farò, sarà).
`),
    sec('B2', 'Passato remoto y concordancia del participio con pronombres', 'El passato remoto es el pasado de la narración escrita y de la historia; en el sur se usa también al hablar.', `
R: Formación regular: -are → -ai, -asti, -ò, -ammo, -aste, -arono (parlai, parlò); -ere → -ei/-etti, -esti, -é/-ette, -emmo, -este, -erono/-ettero; -ire → -ii, -isti, -ì, -immo, -iste, -irono.
R: Irregulares (1.ª, 3.ª sg. y 3.ª pl. irregulares, el resto regular): essere (fui, fosti, fu, fummo, foste, furono), avere (ebbi, avesti, ebbe, …, ebbero), fare (feci, facesti, fece, …, fecero), dire (dissi), venire (venni), vedere (vidi), prendere (presi), scrivere (scrissi), nascere (nacqui).
R: Uso: hechos lejanos y cerrados, sin relación con el presente: "Dante nacque a Firenze nel 1265".
R: Concordancia obligatoria del participio con lo, la, li, le y con ne: "Le foto? Le ho stampate", "Di torte, ne ho fatte due".
T: Passato remoto irregular | Infinitivo | io | lui / lei | loro
| essere | fui | fu | furono
| avere | ebbi | ebbe | ebbero
| fare | feci | fece | fecero
| dire | dissi | disse | dissero
| venire | venni | venne | vennero
| vedere | vidi | vide | videro
E: Garibaldi partì da Quarto nel 1860 e sbarcò in Sicilia. || Garibaldi partió de Quarto en 1860 y desembarcó en Sicilia.
E: Le lettere? Le ho spedite stamattina. || ¿Las cartas? Las envié esta mañana.
X: ✗ "Le ho spedito" → ✓ "Le ho spedite".
X: ✗ "fece" para "hizo" en una conversación sobre ayer (norte) → mejor "ha fatto".
`),
    sec('C1', 'Trapassato remoto y aspecto', 'El trapassato remoto aparece en la prosa literaria tras appena, dopo che, quando con passato remoto.', `
R: Trapassato remoto: passato remoto de avere/essere + participio: "Dopo che ebbe finito, uscì".
R: Solo en subordinadas temporales (appena, dopo che, quando, non appena) con passato remoto en la principal; en el habla se sustituye por el trapassato prossimo o por un infinitivo compuesto (Dopo aver finito, uscì).
R: Aspecto: imperfetto narrativo (periodístico: "Il giorno dopo, il ministro si dimetteva"), stare + gerundio en pasado (stavo per uscire = estaba a punto de salir).
R: Concordanza dei tempi en indicativo: anterioridad (trapassato), simultaneidad (imperfetto), posterioridad (condizionale passato: "Disse che sarebbe venuto").
T: Tiempos de la narración literaria | Relación | Tiempo | Ejemplo
| acción principal | passato remoto | Aprì la porta.
| decorado | imperfetto | La stanza era buia.
| anterioridad inmediata | trapassato remoto | Appena fu entrato, accese la luce.
| futuro en el pasado | condizionale passato | Sapeva che non sarebbe tornato.
E: Non appena ebbe ricevuto la lettera, partì per Milano. || En cuanto hubo recibido la carta, partió hacia Milán.
E: Disse che ci avrebbe raggiunti più tardi. || Dijo que se reuniría con nosotros más tarde.
X: ✗ "Disse che verrà" → ✓ "Disse che sarebbe venuto" (futuro en el pasado = condizionale passato).
X: El trapassato remoto no se usa en oración principal.
`),
  ],
  decks: [
    deck('D1', 'Viaggi e vacanze', vocab(`
il viaggio | i viaggi | el viaje | Buon viaggio!
viaggiare | viaggio | viajar | Mi piace viaggiare in treno.
le vacanze | (f. pl.) | las vacaciones | Dove vai in vacanza?
l'aereo (m.) | gli aerei | el avión | L'aereo parte a mezzogiorno.
il treno | i treni | el tren | Il treno è in ritardo.
il biglietto | i biglietti | el billete | Ho comprato i biglietti online.
la valigia | le valigie | la maleta | La mia valigia è troppo pesante.
l'albergo (m.) | gli alberghi | el hotel | L'albergo è vicino alla stazione.
prenotare | prenoto | reservar | Ho prenotato una camera doppia.
la camera | le camere | la habitación | La camera ha la vista sul mare.
partire | parto | irse, salir | Partiamo domani mattina.
arrivare | arrivo | llegar | Arriviamo a Roma alle dieci.
il ritardo | i ritardi | el retraso | Il volo ha due ore di ritardo.
il passaporto | i passaporti | el pasaporte | Non dimenticare il passaporto!
la spiaggia | le spiagge | la playa | Passiamo la giornata in spiaggia.
la montagna | le montagne | la montaña | D'inverno andiamo in montagna.
visitare | visito | visitar | Abbiamo visitato i musei di Firenze.
il souvenir | i souvenir | el recuerdo (objeto) | Ho comprato dei souvenir per tutti.
l'ufficio turistico (m.) | gli uffici turistici | la oficina de turismo | Chiedi una mappa all'ufficio turistico.
il fine settimana | i fine settimana | el fin de semana | Cosa fai questo fine settimana?
fare bel tempo | fa bel tempo | hacer buen tiempo | Fa bel tempo e fa caldo.
`),
    ),
  ],
  writings: [
    w('A1', 'Il mio fine settimana', '50-70', 'Racconta il tuo fine settimana a un amico italiano.', 'Sabato; domenica; con chi; com’è stato', 'Passato prossimo con avere y essere; marcadores temporales (ieri, sabato scorso, poi)'),
    w('A2', 'Il mio ultimo viaggio', '90-120', 'Racconta in un’e-mail il tuo ultimo viaggio: dove sei andato, com’era il posto, cosa hai fatto e cosa è andato storto.', 'Destinazione; com’era il posto; attività; un imprevisto', 'Passato prossimo y concordancia; imperfetto para describir'),
    w('B1', 'Un ricordo d’infanzia', '130-160', 'Racconta un ricordo d’infanzia per un concorso di racconti: com’era la tua vita allora e cosa è successo quel giorno.', 'Il contesto; le abitudini; l’evento; cosa ne pensi oggi', 'Imperfetto / passato prossimo; trapassato prossimo; marcadores (un giorno, all’improvviso)'),
    w('B1', 'Progetti per il futuro', '120-150', 'Scrivi una lettera a te stesso tra cinque anni: dove sarai, cosa farai e cosa avrai già realizzato.', 'Lavoro; casa; relazioni; sogni', 'Futuro semplice y anteriore; quando / appena + futuro; futuro de probabilidad'),
    w('B2', 'Biografia di un personaggio storico', '170-200', 'Scrivi la biografia di un personaggio storico italiano per un’enciclopedia scolastica.', 'Nascita e formazione; opere o imprese; momenti chiave; eredità', 'Passato remoto; concordancia con pronombres; trapassato'),
    w('C1', 'Racconto breve', '230-270', 'Scrivi un racconto breve al passato remoto che cominci con: «Quella sera nessuno notò lo sconosciuto che entrò nel caffè.»', 'Situazione iniziale; elemento perturbatore; sviluppo; finale', 'Passato remoto / imperfetto; trapassato remoto; futuro nel passato (condizionale passato)'),
  ],
  exercises: `
fix | A1 | Ieri ho andato al cinema. | Ieri sono andato al cinema. | andare con essere. |
cloze | A1 | Ho ___ (fare) i compiti. | fatto | fare → fatto. |
cloze | A2 | Giulia è ___ (partire) ieri. | partita | essere: concordancia con el sujeto. |
fix | A2 | Il film mi ha piaciuto molto. | Il film mi è piaciuto molto. | piacere con essere. |
cloze | A2 | La torta? L'ho ___ (mangiare). | mangiata | Pronombre la delante: concordancia. |
cloze | A2 | Da bambino ___ (giocare) sempre a calcio. | giocavo | Costumbre: imperfetto. |
cloze | B1 | Dormivo quando ___ (squillare) il telefono. | è squillato | Acción puntual: passato prossimo. |
fix | B1 | Ieri ha fatto bel tempo tutto il giorno e c'era il sole. | Ieri faceva bel tempo tutto il giorno e c'era il sole. | Descripción: imperfetto. |
cloze | B1 | Quando sono arrivato, il film ___ già cominciato. | era | Trapassato prossimo. |
cloze | B1 | Domani ___ (andare) a Napoli. | andrò | andare → andrò. |
trans | B1 | Probabilidad: Probablemente sono le otto. | Saranno le otto. | Futuro de probabilidad. |
cloze | B2 | Dante ___ (nascere) a Firenze nel 1265. | nacque | Passato remoto de nascere. |
fix | B2 | Le lettere? Le ho spedito ieri. | Le lettere? Le ho spedite ieri. | Concordancia con le. |
fix | C1 | Disse che verrà domani. | Disse che sarebbe venuto il giorno dopo. ~ Disse che sarebbe venuto. | Futuro en el pasado: condizionale passato. |
cloze | C1 | Dopo che ___ finito, uscì. (trapassato remoto) | ebbe | Trapassato remoto: ebbe + participio. |
`,
})

// =============================================================== Cap. 08
const CAP08 = chapter('Cap08', 'El verbo III: congiuntivo, condizionale, pasiva y estilo indirecto', 'Expresar opinión, duda y deseo, construir el periodo hipotético y transmitir lo que otros dicen.', {
  sections: [
    sec('A1', 'Condicional de cortesía', 'Tres fórmulas del condizionale para pedir con cortesía desde el primer día.', `
R: Vorrei … (querría): "Vorrei un caffè".
R: Potrebbe … ? / Potresti … ? (¿podría(s)…?).
R: Mi piacerebbe … (me gustaría): "Mi piacerebbe visitare Roma".
T: Cortesía | Fórmula | Ejemplo
| vorrei | Vorrei prenotare un tavolo.
| potrebbe | Potrebbe ripetere, per favore?
| mi piacerebbe | Mi piacerebbe imparare l'italiano.
E: Buongiorno, vorrei due biglietti per Firenze. || Buenos días, querría dos billetes para Florencia.
E: Scusi, potrebbe aiutarmi? || Perdone, ¿podría ayudarme?
X: ✗ "Voglio un caffè" en un bar suena brusco → ✓ "Vorrei un caffè".
`),
    sec('A2', 'Obligación y consejos: bisogna, dovere, dovresti', 'Antes del congiuntivo: obligación con infinitivo y consejos con el condicional de dovere.', `
R: bisogna / è necessario + infinitivo (hace falta): "Bisogna prenotare".
R: dovere + infinitivo: "Devo partire"; non dovere = no deber (prohibición o no necesidad según contexto).
R: Consejo: dovresti / dovrebbe + inf.; al posto tuo + condizionale ("Al posto tuo, prenderei il treno").
R: ci vuole / ci vogliono (se necesita/n): "Ci vuole un'ora", "Ci vogliono tre uova".
T: Obligación y consejo | Estructura | Ejemplo
| bisogna + inf. | Bisogna arrivare presto.
| dovere + inf. | Devi compilare il modulo.
| dovresti + inf. | Dovresti riposarti.
| ci vuole / ci vogliono | Ci vogliono due ore.
E: Bisogna bere molta acqua quando fa caldo. || Hay que beber mucha agua cuando hace calor.
E: Dovresti chiamare tua madre. || Deberías llamar a tu madre.
X: ✗ "Ci vuole tre ore" → ✓ "Ci vogliono tre ore" (concuerda).
`),
    sec('B1', 'Congiuntivo presente', 'El congiuntivo aparece tras verbos de opinión, deseo, duda, sentimiento y tras ciertas conjunciones. ¡Ojo!: en italiano "penso che" lleva congiuntivo.', `
R: Formación: -are → -i, -i, -i, -iamo, -iate, -ino (parli); -ere/-ire → -a, -a, -a, -iamo, -iate, -ano (scriva, dorma, finisca).
R: Irregulares: essere (sia, siamo, siate, siano), avere (abbia), andare (vada), fare (faccia), venire (venga), dare (dia), stare (stia), dire (dica), potere (possa), volere (voglia), dovere (debba), sapere (sappia), uscire (esca).
R: Usos: opinión (penso, credo, mi sembra che), deseo y voluntad (voglio, spero che), duda (non so se, dubito che), sentimiento (sono contento, ho paura che), expresiones impersonales (è importante, è possibile, bisogna che).
R: Conjunciones: benché / sebbene / nonostante (aunque), affinché / perché (para que), prima che (antes de que), a meno che (a menos que), purché (con tal de que), senza che (sin que).
R: Mismo sujeto → infinitivo: "Penso di avere ragione" (no "penso che io abbia"); "prima di partire".
T: Congiuntivo presente | Persona | parlare | scrivere | essere | avere | fare
| che io | parli | scriva | sia | abbia | faccia
| che tu | parli | scriva | sia | abbia | faccia
| che lui / lei | parli | scriva | sia | abbia | faccia
| che noi | parliamo | scriviamo | siamo | abbiamo | facciamo
| che voi | parliate | scriviate | siate | abbiate | facciate
| che loro | parlino | scrivano | siano | abbiano | facciano
E: Penso che Marco abbia ragione. || Creo que Marco tiene razón.
E: Benché sia stanca, continuo a lavorare. || Aunque estoy cansada, sigo trabajando.
X: ✗ "Penso che Marco ha ragione" (habla) → estándar: "Penso che Marco abbia ragione".
X: ✗ "Spero che io vinca" → ✓ "Spero di vincere".
X: En las tres personas del singular la forma es igual: añade el sujeto si hay ambigüedad (che io/tu/lui sia).
`),
    sec('B1', 'Congiuntivo imperfetto, condizionale semplice y periodo hipotético de 2.º tipo', 'El congiuntivo imperfetto se usa tras un verbo en pasado o condicional, y en las hipótesis irreales de presente.', `
R: Congiuntivo imperfetto: -assi, -assi, -asse, -assimo, -aste, -assero (parlassi); -essi (scrivessi); -issi (dormissi). Irregulares: essere (fossi, fosse, fossimo, foste, fossero), dare (dessi), stare (stessi), fare (facessi), dire (dicessi), bere (bevessi).
R: Condizionale semplice: raíz del futuro + -ei, -esti, -ebbe, -emmo, -este, -ebbero: parlerei, sarei, avrei, andrei, farei, vorrei, potrei.
R: Periodo ipotetico 1.º (real): se + presente → presente/futuro: "Se piove, resto a casa".
R: Periodo ipotetico 2.º (posible/irreal de presente): se + congiuntivo imperfetto → condizionale semplice: "Se avessi tempo, viaggerei di più".
R: Concordancia: verbo principal en pasado o condicional + congiuntivo imperfetto: "Pensavo che fosse vero", "Vorrei che tu venissi".
T: Periodo ipotetico | Tipo | Condición (se) | Consecuencia
| 1.º real | se + presente | presente / futuro / imperativo
| 2.º posible / irreal presente | se + congiuntivo imperfetto | condizionale semplice
| 3.º irreal pasado (B2) | se + congiuntivo trapassato | condizionale composto
E: Se fossi in te, accetterei l'offerta. || Yo en tu lugar aceptaría la oferta.
E: Vorrei che tu mi dicessi la verità. || Querría que me dijeras la verdad.
X: ✗ "Se avrei tempo" → ✓ "Se avessi tempo" (nunca condicional tras se hipotético).
X: ✗ "Vorrei che tu vieni" → ✓ "Vorrei che tu venissi".
`),
    sec('B2', 'Congiuntivo passato y trapassato, consecutio temporum, 3.er tipo, pasiva y estilo indirecto', 'El bloque central del B2: tiempos compuestos del congiuntivo, su concordancia completa, la hipótesis irreal de pasado, la pasiva con venire/andare/si y el discurso indirecto.', `
R: Congiuntivo passato (presente de avere/essere en congiuntivo + participio) y trapassato (imperfetto + participio): "Penso che sia partito", "Pensavo che fosse partito".
R: Consecutio temporum: principal en presente → cong. presente (simultáneo), passato (anterior), futuro (posterior); principal en pasado → cong. imperfetto (simultáneo), trapassato (anterior), condizionale passato (posterior: "Pensavo che sarebbe venuto").
R: Periodo ipotetico 3.º: se + congiuntivo trapassato → condizionale composto: "Se avessi studiato, avrei superato l'esame"; mixto: "Se avessi studiato, ora avrei un lavoro migliore".
R: Pasiva: essere + participio (cualquier tiempo); venire + participio (solo tiempos simples, proceso: "La legge viene approvata"); andare + participio (= deve essere: "Il modulo va compilato"); si passivante ("Si vendono case").
R: Estilo indirecto en pasado: presente → imperfetto, passato prossimo → trapassato, futuro → condizionale passato, imperativo → di + infinitivo o che + congiuntivo; oggi → quel giorno, domani → il giorno dopo, qui → lì.
T: Consecutio temporum | Principal | Anterior | Simultáneo | Posterior
| presente (Penso che…) | sia partito | parta | partirà
| pasado (Pensavo che…) | fosse partito | partisse | sarebbe partito
| condizionale (Vorrei che…) | fosse partito | partisse | —
E: Se mi avessi avvisato, ti sarei venuto a prendere. || Si me hubieras avisado, habría ido a buscarte.
E: Il modulo va consegnato entro venerdì e viene esaminato in una settimana. || El formulario debe entregarse antes del viernes y se examina en una semana.
X: ✗ "Se avrei saputo" → ✓ "Se avessi saputo".
X: ✗ "La casa è venuta venduta" → venire solo en tiempos simples: "La casa è stata venduta".
X: ✗ "Ha detto che verrà domani" (pasado lejano) → ✓ "Ha detto che sarebbe venuto il giorno dopo".
`),
    sec('C1', 'Subordinadas implícitas: gerundio, participio e infinitivo compuesto', 'El italiano culto condensa las subordinadas con formas no personales del verbo.', `
R: Gerundio presente (simultaneidad, causa, modo, condición; mismo sujeto): "Studiando di più, passeresti l'esame"; gerundio passato (anterioridad: avendo/essendo + participio): "Avendo finito il lavoro, uscì".
R: Participio passato absoluto (anterioridad, con concordancia; puede tener sujeto propio): "Finito il lavoro, uscimmo", "Arrivati a casa, ci mettemmo a cenare", "Partita la nave, il porto si svuotò".
R: Infinito composto (anterioridad): "Dopo aver mangiato", "Mi dispiace di non averti chiamato", "È stato un errore aver accettato".
R: Pronombres enclíticos con estas formas: "Avendolo saputo", "Dettogli questo", "Dopo averla vista".
R: Congiuntivo con valor exhortativo y desiderativo independiente: "Che entri pure!", "Magari fosse vero!", "Fosse per me…".
T: Subordinadas implícitas | Forma | Equivale a | Ejemplo
| gerundio presente | mientras / si / porque | Leggendo s'impara.
| gerundio passato | como / después de que | Essendo arrivato tardi, non trovò posto.
| participio absoluto | una vez que | Chiusa la porta, se ne andò.
| infinito composto | después de / de haber | Dopo aver letto il libro, ho visto il film.
E: Terminata la riunione, i partecipanti hanno firmato il verbale. || Terminada la reunión, los participantes firmaron el acta.
E: Avendone parlato con il direttore, abbiamo deciso di rinviare il progetto. || Tras haberlo hablado con el director, decidimos aplazar el proyecto.
X: ✗ "Uscendo di casa, ha cominciato a piovere" (sujetos distintos) → ✓ "Mentre uscivo di casa, ha cominciato a piovere".
X: ✗ "Finito la riunione" → ✓ "Finita la riunione" (concordancia del participio absoluto).
`),
  ],
  decks: [
    deck('D1', 'Lavoro e società', vocab(`
il lavoro | i lavori | el trabajo | Cerco lavoro nel settore informatico.
il posto di lavoro | i posti di lavoro | el puesto de trabajo | Ha trovato un posto di lavoro a Milano.
l'azienda (f.) | le aziende | la empresa | L'azienda ha duecento dipendenti.
il dipendente | i dipendenti | el empleado | I dipendenti hanno ricevuto un premio.
il capo | i capi | el jefe | Il mio capo è molto esigente.
il collega | i colleghi / le colleghe | el compañero de trabajo | Pranzo con i colleghi.
lo stipendio | gli stipendi | el sueldo | Lo stipendio arriva il 27.
la riunione | le riunioni | la reunión | La riunione è rimandata a giovedì.
le ferie | (f. pl.) | las vacaciones (laborales) | Prendo due settimane di ferie.
la disoccupazione | — | el paro | La disoccupazione è scesa.
assumere | assumo, assunto | contratar | L'azienda assumerà dieci persone.
licenziare | licenzio | despedir | Hanno licenziato cinquanta operai.
dimettersi | mi dimetto, dimesso | dimitir | Si è dimessa per aprire un'attività.
il contratto | i contratti | el contrato | Ho firmato un contratto a tempo indeterminato.
il curriculum | i curriculum | el currículum | Invii il curriculum e una lettera di presentazione.
il colloquio di lavoro | i colloqui | la entrevista de trabajo | Domani ho un colloquio di lavoro.
lo smart working | — | el teletrabajo | Faccio smart working due giorni a settimana.
lo sciopero | gli scioperi | la huelga | I treni sono fermi per lo sciopero.
il sindacato | i sindacati | el sindicato | Il sindacato chiede un aumento.
esigere | esigo, esatto | exigir | Il cliente esige un rimborso.
la legge | le leggi | la ley | La nuova legge entra in vigore a gennaio.
`),
    ),
  ],
  writings: [
    w('A1', 'Al ristorante', '50-70', 'Scrivi un breve dialogo al ristorante: prenoti, ordini e chiedi il conto con gentilezza.', 'Prenotazione; ordinazione; una domanda al cameriere; il conto', 'vorrei; potrebbe; mi piacerebbe'),
    w('A2', 'Consigli a un amico stressato', '90-110', 'Un amico è molto stressato per il lavoro. Scrivigli un messaggio con dei consigli.', 'Il problema; consigli per il lavoro; consigli per la salute; una proposta', 'bisogna + inf.; dovresti; al posto tuo + condizionale'),
    w('B1', 'Se fossi ministro…', '140-170', 'Un giornale chiede ai lettori cosa farebbero se fossero ministro dell’Istruzione. Scrivi la tua risposta.', 'Situazione; tre misure; perché; cosa speri per il futuro', 'Congiuntivo presente (penso che, è importante che); periodo hipotético de 2.º tipo'),
    w('B2', 'Verbale di una riunione', '170-200', 'Scrivi il verbale di una riunione di lavoro: riferisci ciò che è stato detto e cosa si sarebbe dovuto fare.', 'Partecipanti e ordine del giorno; interventi; decisioni; cose da fare', 'Estilo indirecto en pasado; pasiva con venire / andare; periodo hipotético de 3.er tipo'),
    w('C1', 'Lettera aperta', '230-270', 'Scrivi una lettera aperta al direttore della tua azienda per sostenere la settimana corta di quattro giorni.', 'Contesto; argomenti economici; argomenti umani; risposta alle obiezioni', 'Subordinadas implícitas (gerundio, participio, infinito composto); consecutio temporum; congiuntivo exhortativo'),
  ],
  exercises: `
cloze | A1 | ___ un caffè, per favore. (cortesía) | Vorrei | Condizionale de volere. |
fix | A2 | Ci vuole tre ore per arrivare. | Ci vogliono tre ore per arrivare. | ci vogliono con plural. |
cloze | A2 | ___ riposarti un po'. (deberías) | Dovresti | Condizionale de dovere. |
cloze | B1 | Penso che Marco ___ (avere) ragione. | abbia | penso che + congiuntivo. |
cloze | B1 | Benché ___ (essere) stanca, continuo. | sia | benché + congiuntivo. |
fix | B1 | Spero che io vinca la gara. | Spero di vincere la gara. | Mismo sujeto: di + infinitivo. |
fix | B1 | Se avrei tempo, viaggerei di più. | Se avessi tempo, viaggerei di più. | se + congiuntivo imperfetto. |
trans | B1 | Hipótesis 2.º tipo: Non ho soldi. Non compro la casa. | Se avessi soldi, comprerei la casa. | se + cong. imperfetto → condizionale. |
cloze | B1 | Vorrei che tu ___ (venire) con me. | venissi | condizionale + congiuntivo imperfetto. |
fix | B2 | Se avrei studiato, avrei passato l'esame. | Se avessi studiato, avrei passato l'esame. | 3.er tipo: congiuntivo trapassato. |
cloze | B2 | Pensavo che lui ___ già ___ . (partire, anterior) | fosse partito | Pasado + anterior: congiuntivo trapassato. |
trans | B2 | Con andare: Il modulo deve essere compilato. | Il modulo va compilato. | andare + participio = deve essere. |
trans | B2 | Indirecto: Ha detto: «Verrò domani.» (pasado) | Ha detto che sarebbe venuto il giorno dopo. | futuro → condizionale passato. |
trans | C1 | Participio absoluto: Dopo che la riunione è finita, siamo usciti. | Finita la riunione, siamo usciti. | Participio absoluto concordado. |
trans | C1 | Gerundio passato: Poiché aveva finito il lavoro, uscì. | Avendo finito il lavoro, uscì. | avendo + participio. |
`,
})

// =============================================================== Cap. 09
const CAP09 = chapter('Cap09', 'Sintaxis de la oración simple y compuesta', 'Negar, preguntar, coordinar y construir relativas y subordinadas de todo tipo.', {
  sections: [
    sec('A1', 'Negación y preguntas', 'En italiano la doble negación es obligatoria cuando el elemento negativo va detrás del verbo.', `
R: non delante del verbo: "Non parlo tedesco".
R: Doble negación: non … mai, non … niente/nulla, non … nessuno, non … più (ya no), non … ancora (todavía no), non … né … né: "Non vedo nessuno", "Non mangio mai carne".
R: Si el elemento negativo va delante del verbo, no hay non: "Nessuno è venuto", "Mai visto!".
R: Preguntas: por entonación (Parli italiano?) o con interrogativos: chi, che cosa (cosa), dove, quando, come, perché, quanto/a/i/e, quale/quali.
T: Negaciones | Negación | Significado | Ejemplo
| non … mai | nunca | Non bevo mai caffè.
| non … niente | nada | Non ho mangiato niente.
| non … nessuno | nadie | Non conosco nessuno.
| non … più | ya no | Non abito più qui.
| non … ancora | todavía no | Non è ancora arrivato.
E: Non ho visto nessuno e non ho comprato niente. || No he visto a nadie y no he comprado nada.
E: Dove abiti? – Abito a Torino, ma non da molto. || ¿Dónde vives? – Vivo en Turín, pero no desde hace mucho.
X: ✗ "Ho visto nessuno" → ✓ "Non ho visto nessuno".
X: ✗ "Qual'è" → ✓ "Qual è".
`),
    sec('A2', 'Coordinación y subordinadas básicas', 'Conjunciones y conectores frecuentes para unir oraciones.', `
R: Coordinación: e, ma, o, però (pero), quindi / allora (así que), anche (también), neanche / nemmeno (tampoco).
R: Causa: perché (porque, respuesta a perché?), siccome (como, al principio).
R: Tiempo: quando, mentre, dopo, prima.
R: Condición real: se + presente.
T: Conectores básicos | Conector | Ejemplo
| perché | Resto a casa perché sono malato.
| siccome | Siccome piove, prendo un taxi.
| quindi | È tardi, quindi torno a casa.
| mentre | Mentre cucino, ascolto la radio.
| neanche | Non mi piace il tè. – Neanche a me.
E: Siccome ero stanco, sono tornato presto. || Como estaba cansado, volví pronto.
E: Non mi piace il calcio. – Neanche a me! || No me gusta el fútbol. – ¡A mí tampoco!
X: ✗ "Perché piove, prendo un taxi" (al principio) → ✓ "Siccome piove, prendo un taxi".
X: ✗ "Anche a me" tras negación → ✓ "Neanche a me".
`),
    sec('B1', 'Relativos che y cui', 'che sustituye a sujeto y objeto directo; cui se usa tras preposición.', `
R: che (sujeto u objeto directo, invariable): "La ragazza che parla è mia sorella", "Il libro che leggo è bello".
R: cui tras preposición: a cui, di cui, con cui, in cui, per cui, da cui: "La città in cui sono nato", "Il ragazzo di cui ti ho parlato".
R: il cui / la cui / i cui / le cui (cuyo): el artículo concuerda con lo poseído: "Lo scrittore il cui libro ho letto".
R: dove / in cui para lugares; quando / in cui para tiempo: "Il giorno in cui ci siamo conosciuti".
T: Relativos | Relativo | Función | Ejemplo
| che | sujeto / OD | Il film che ho visto è bello.
| a cui | indirecto | La persona a cui ho scritto…
| di cui | de + nombre | Il progetto di cui parliamo…
| in cui | lugar / tiempo | La casa in cui abito…
| il cui | cuyo | L'autore il cui romanzo…
E: È il ristorante in cui abbiamo cenato e di cui ti ho parlato. || Es el restaurante donde cenamos y del que te hablé.
E: La collega con cui lavoro è di Bari. || La compañera con la que trabajo es de Bari.
X: ✗ "Il ragazzo che ti ho parlato" → ✓ "Il ragazzo di cui ti ho parlato".
X: ✗ "La persona a che ho scritto" → ✓ "a cui".
`),
    sec('B1', 'Subordinadas con congiuntivo y con infinitivo', 'Concesivas, finales y temporales que exigen congiuntivo, y sus equivalentes con infinitivo.', `
R: Concesivas + congiuntivo: benché, sebbene, nonostante, malgrado: "Sebbene piova, esco"; anche se + indicativo: "Anche se piove, esco".
R: Finales: affinché / perché + congiuntivo (sujetos distintos): "Te lo spiego perché tu capisca"; per + infinitivo (mismo sujeto): "Studio per imparare".
R: Temporales: prima che + congiuntivo / prima di + infinitivo; finché (non) + indicativo (hasta que); dopo che + indicativo / dopo + infinitivo compuesto.
R: Condicionales: a condizione che, purché, a meno che, nel caso che/in caso + congiuntivo.
R: perché + indicativo = porque; perché + congiuntivo = para que.
T: Conjunciones | Conjunción | Modo | Ejemplo
| benché / sebbene | congiuntivo | Benché sia tardi, lavoro.
| anche se | indicativo | Anche se è tardi, lavoro.
| affinché | congiuntivo | Parlo piano affinché tutti capiscano.
| prima che | congiuntivo | Esco prima che piova.
| finché | indicativo | Aspetto finché arrivi tu.
E: Ti presto il libro purché tu me lo restituisca entro lunedì. || Te dejo el libro con tal de que me lo devuelvas antes del lunes.
E: Usciamo prima che cominci a piovere. || Salgamos antes de que empiece a llover.
X: ✗ "Sebbene piove" → ✓ "Sebbene piova".
X: ✗ "Anche se piova" → ✓ "Anche se piove" (anche se + indicativo).
`),
    sec('B2', 'Il quale, chi, ciò che y discurso indirecto', 'Relativos de registro formal, el relativo indefinido chi y las preguntas indirectas.', `
R: il quale / la quale / i quali / le quali: alternativa formal a che y cui, útil para evitar ambigüedad: "Ho parlato con la sorella di Marco, la quale lavora a Roma".
R: Con preposición se une al artículo: al quale, della quale, nei quali.
R: chi (= la persona que, quien): verbo en singular: "Chi studia, impara"; "Non so chi sia".
R: ciò che / quello che (lo que): "Ciò che dici è vero".
R: Interrogativas indirectas con congiuntivo (formal) o indicativo (habla): "Mi chiedo se sia vero", "Non so dove abiti".
T: Relativos formales | Relativo | Uso | Ejemplo
| il quale | sujeto (formal) | Il direttore, il quale era assente, …
| al quale | indirecto | Il cliente al quale ho scritto…
| del quale | de + nombre | Il libro del quale ti ho parlato…
| chi | quien (indefinido) | Chi arriva tardi aspetta fuori.
| ciò che | lo que | Ciò che conta è partecipare.
E: Ho incontrato la moglie di Paolo, la quale mi ha raccontato tutto. || Me encontré con la mujer de Paolo, que me lo contó todo.
E: Non so chi abbia preso le chiavi. || No sé quién ha cogido las llaves.
X: ✗ "Chi studiano imparano" → ✓ "Chi studia impara" (chi va con singular).
X: ✗ "Quello che che dici" (duplicado) → ✓ "Quello che dici".
`),
    sec('C1', 'Frases escindidas, dislocación e inversión', 'Recursos de énfasis y cohesión del italiano culto y del habla espontánea.', `
R: Frase escindida: è … che / è … a + infinitivo: "È Marco che ha ragione", "È stato lui a dirmelo", "È per questo che non sono venuto".
R: Dislocación a la izquierda con pronombre de repetición: "Il libro, l'ho già letto", "Di questo, ne parliamo domani", "A Maria, le ho scritto ieri".
R: Dislocación a la derecha (habla): "L'hai visto, il film?".
R: Inversión sujeto-verbo con verbos inacusativos y para focalizar: "È arrivato Marco", "Sono successe molte cose".
R: Tema / rema: lo conocido al principio, lo nuevo al final: "A pagare sarà la comunità".
T: Énfasis | Recurso | Ejemplo
| frase escindida | È stata Giulia a vincere.
| è … che | È proprio questo che non capisco.
| dislocación izquierda | La pizza, la preparo io.
| dislocación derecha | Lo compri tu, il pane?
| inversión | È arrivata la primavera.
E: È solo leggendo molto che si arricchisce il lessico. || Solo leyendo mucho se enriquece el vocabulario.
E: Queste cose, non le dimenticherò mai. || Estas cosas no las olvidaré nunca.
X: ✗ "Il libro, ho già letto" → ✓ "Il libro, l'ho già letto" (pronombre de repetición obligatorio con OD dislocado).
X: ✗ "È lui che hanno detto" → ✓ "È lui che l'ha detto" / "È stato lui a dirlo".
`),
  ],
  decks: [
    deck('D1', 'Tempo libero', vocab(`
il tempo libero | — | el tiempo libre | Nel tempo libero leggo molto.
uscire | esco | salir | Usciamo stasera?
il cinema | i cinema | el cine | Andiamo al cinema sabato?
il concerto | i concerti | el concierto | Il concerto comincia alle nove.
la mostra | le mostre | la exposición | C'è una mostra su Caravaggio.
la piscina | le piscine | la piscina | Vado in piscina due volte a settimana.
la palestra | le palestre | el gimnasio | Mi sono iscritto in palestra.
correre | corro | correr | Corro tutte le mattine al parco.
la passeggiata | le passeggiate | el paseo | Facciamo una passeggiata in centro?
la bicicletta | le biciclette | la bicicleta | Vado al lavoro in bicicletta.
giocare a | gioco a | jugar a | Gioco a tennis il martedì.
suonare | suono | tocar (un instrumento) | Mio fratello suona la chitarra.
leggere | leggo, letto | leer | Mi piace leggere gialli.
il romanzo | i romanzi | la novela | Questo romanzo è appassionante.
la canzone | le canzoni | la canción | È la mia canzone preferita.
il videogioco | i videogiochi | el videojuego | Mio figlio adora i videogiochi.
invitare | invito | invitar | Ti invito a cena.
avere voglia di | ho voglia di | tener ganas de | Ho voglia di vedere un film.
divertirsi | mi diverto | divertirse | Ci siamo divertiti molto alla festa.
annoiarsi | mi annoio | aburrirse | Non mi annoio mai.
insieme | — | juntos | Facciamo sport insieme?
`),
    ),
  ],
  writings: [
    w('A1', 'Domande al mio corrispondente', '50-70', 'Scrivi un’e-mail al tuo nuovo corrispondente: presentati brevemente e fagli otto domande.', 'Presentazione; domande sulla famiglia; domande sul tempo libero; proposta', 'Preguntas con interrogativos; doble negación'),
    w('A2', 'Un invito', '70-100', 'Invita un amico a fare un’attività con te questo fine settimana. Proponi due opzioni.', 'Le due proposte; luogo e ora; cosa portare; richiesta di risposta', 'Conectores (perché, siccome, quindi); se + presente'),
    w('B1', 'Il posto delle mie vacanze ideali', '130-160', 'Descrivi per un blog di viaggi il posto in cui vorresti passare le vacanze ideali e le persone con cui partiresti.', 'Il luogo; cosa si fa; le persone; perché', 'Relativos che / cui / il cui; subordinadas con congiuntivo (benché, affinché, prima che)'),
    w('B2', 'Lettera di motivazione', '170-200', 'Scrivi una lettera di motivazione per uno stage in un’azienda italiana, spiegando le ragioni per le quali la scegli.', 'Il tuo profilo; l’azienda; i progetti ai quali vuoi partecipare; i tuoi punti di forza', 'il quale / al quale / per il quale; ciò che; interrogativas indirectas'),
    w('C1', 'Editoriale', '230-270', 'Scrivi l’editoriale di un giornale universitario sul ruolo dell’intelligenza artificiale nell’università.', 'Situazione; opportunità; rischi; presa di posizione', 'Frases escindidas (è … che); dislocación; inversión; connettivi colti'),
  ],
  exercises: `
fix | A1 | Ho visto nessuno. | Non ho visto nessuno. | Doble negación obligatoria. |
fix | A1 | Nessuno non è venuto. | Nessuno è venuto. | Negativo delante del verbo: sin non. |
cloze | A1 | Non bevo ___ caffè la sera. (nunca) | mai | non … mai. |
fix | A2 | Perché piove, prendo un taxi. | Siccome piove, prendo un taxi. | Causa al principio: siccome. |
fix | A2 | Non mi piace il tè. – Anche a me. | Non mi piace il tè. – Neanche a me. | Tras negación: neanche. |
cloze | B1 | Il ragazzo di ___ ti ho parlato è qui. | cui | Preposición + cui. |
cloze | B1 | La città in ___ sono nato è piccola. | cui | in cui = donde. |
fix | B1 | Il libro che ti ho parlato è bello. | Il libro di cui ti ho parlato è bello. | parlare di → di cui. |
cloze | B1 | Sebbene ___ (piovere), esco. | piova | sebbene + congiuntivo. |
fix | B1 | Anche se piova, esco. | Anche se piove, esco. | anche se + indicativo. |
cloze | B2 | Ho scritto al cliente al ___ avevi risposto. | quale | al quale. |
fix | B2 | Chi studiano imparano. | Chi studia impara. | chi + singular. |
fix | C1 | Il libro, ho già letto. | Il libro, l'ho già letto. | Dislocación: pronombre de repetición. |
trans | C1 | Frase escindida: Giulia ha vinto. (énfasis en Giulia) | È stata Giulia a vincere. ~ È Giulia che ha vinto. | è … a + infinitivo / è … che. |
`,
})

// =============================================================== Cap. 10
const CAP10 = chapter('Cap10', 'Estilo avanzado, conectores y léxico contrastivo', 'Argumentar (B2), escribir con conectores cultos y partículas idiomáticas (C1) y evitar los falsos amigos del español.', {
  sections: [
    sec('A1', 'Opinar con frases sencillas', 'Las primeras fórmulas para opinar y reaccionar.', `
R: Secondo me…, Per me…, Mi piace / non mi piace + singular; mi piacciono + plural.
R: Acuerdo y desacuerdo: Sono d'accordo. / Non sono d'accordo. / Anche a me. / Neanche a me.
R: Valorar: È bello / brutto / interessante / noioso.
T: Opinar | Función | Fórmula
| opinión | Secondo me è interessante.
| gusto (sg.) | Mi piace la pizza.
| gusto (pl.) | Mi piacciono i film italiani.
| acuerdo | Sono d'accordo con te.
E: Secondo me questo film è troppo lungo. || En mi opinión esta película es demasiado larga.
E: Mi piacciono molto le città d'arte. || Me gustan mucho las ciudades de arte.
X: ✗ "Mi piace i film" → ✓ "Mi piacciono i film".
`),
    sec('A2', 'Ordenar y enriquecer el discurso', 'Conectores para ordenar ideas, añadir información y concluir.', `
R: Orden: prima, poi, dopo, infine, alla fine.
R: Adición: anche, inoltre, in più.
R: Ejemplo: per esempio, come.
R: Consecuencia: quindi, allora, per questo.
T: Conectores A2 | Función | Conector
| ordenar | prima, poi, infine
| añadir | inoltre, in più
| ejemplificar | per esempio
| concluir | quindi, per questo
E: Prima leggo il testo, poi cerco le parole e infine scrivo un riassunto. || Primero leo el texto, luego busco las palabras y por último escribo un resumen.
E: L'appartamento è grande; in più, è vicino alla metro. || El piso es grande; además, está cerca del metro.
X: ✗ "Per questo che…" → ✓ "Per questo…" / "È per questo che…".
`),
    sec('B1', "Argumentar: da un lato… dall'altro, invece, penso che", 'Estructurar ventajas e inconvenientes y expresar la opinión con congiuntivo.', `
R: Da un lato…, dall'altro… / Da una parte…, dall'altra…
R: Contraste: invece, mentre, al contrario.
R: Opinión con congiuntivo: penso / credo / mi sembra / ritengo che + congiuntivo; secondo me / a mio parere + indicativo.
R: Causa y consecuencia: grazie a, a causa di, per questo motivo, di conseguenza.
T: Argumentación B1 | Función | Fórmula
| pro y contra | Da un lato…, dall'altro…
| contraste | Invece…
| opinión | Penso che sia… / Secondo me è…
| consecuencia | Di conseguenza…
E: Da un lato lo smart working fa risparmiare tempo, dall'altro isola le persone. || Por un lado el teletrabajo ahorra tiempo; por otro, aísla a las personas.
E: Credo che bisognerebbe investire di più nei trasporti pubblici. || Creo que habría que invertir más en transporte público.
X: ✗ "Secondo me sia" → ✓ "Secondo me è" (con secondo me, indicativo).
`),
    sec('B2', 'Conectores argumentativos estándar', 'Los conectores que se esperan en un texto B2.', `
R: Oposición/concesión: tuttavia, però, eppure (y sin embargo), comunque, nonostante + nombre/congiuntivo, anche se + indicativo.
R: Explicación y causa: infatti (en efecto), poiché, dato che, visto che, in quanto.
R: Consecuencia: pertanto, perciò, di conseguenza, quindi.
R: Adición y dobles: inoltre, oltre a ciò; non solo … ma anche; sia … sia / sia … che; né … né (con doble negación: "Non ho né tempo né voglia").
R: Conclusión: insomma, in conclusione, in sintesi, tutto sommato.
T: Conectores B2 | Función | Conector | Ejemplo
| oposición | tuttavia | È caro; tuttavia, vale la pena.
| sorpresa | eppure | Ha studiato tanto, eppure non ha passato l'esame.
| explicación | infatti | Bisogna agire. Infatti la situazione è grave.
| consecuencia | pertanto | Pertanto, il progetto è rinviato.
| doble | non solo … ma anche | Non solo canta, ma anche compone.
E: Non solo la misura è costosa, ma è anche inefficace. || La medida no solo es costosa, sino también ineficaz.
E: Nonostante la pioggia, la manifestazione si è svolta regolarmente. || Pese a la lluvia, la manifestación se desarrolló con normalidad.
X: ✗ "infatti" como "de hecho, en realidad" con valor de contraste → introduce una confirmación: para contraste usa "in realtà".
X: ✗ "Non ho né tempo né voglia" ✓ / ✗ "Ho né tempo né voglia" (falta non).
`),
    sec('C1', 'Conectores cultos y partículas idiomáticas', 'Conectores del registro académico (bensì, qualora, purché, nondimeno) y los verbos pronominales idiomáticos que distinguen a un hablante C1.', `
R: Conectores cultos: bensì (sino, tras negación: "Non è un errore, bensì una scelta"), qualora + congiuntivo (en caso de que), purché + congiuntivo (con tal de que), nondimeno / ciononostante (no obstante), laddove (mientras que; allí donde), giacché (ya que), sicché (de modo que), ovvero (o sea; o), altresì (asimismo).
R: Verbos pronominales idiomáticos: farcela (lograrlo: Ce l'ho fatta!), andarsene (irse: Me ne vado), cavarsela (apañárselas), prendersela (ofenderse), fregarsene (pasar de algo, coloquial), smetterla (dejarlo, parar: Smettila!), metterci (tardar: Ci metto un'ora), volerci (hacer falta: Ci vuole pazienza), sentirsela (sentirse con ánimos), aspettarsela (esperárselo).
R: Conjugación: los pronombres se combinan y cambian en tiempos compuestos: "Ce l'abbiamo fatta", "Se n'è andato", "Me la sono cavata", "Se l'è presa".
T: Partículas idiomáticas | Verbo | Significado | Ejemplo
| farcela | lograrlo | Ce l'ho fatta a finire in tempo.
| andarsene | irse | Me ne vado, è tardi.
| cavarsela | apañárselas | All'esame me la sono cavata.
| prendersela | ofenderse | Non prendertela, scherzavo.
| metterci | tardar | Quanto ci metti ad arrivare?
| volerci | hacer falta | Ci vuole tanta pazienza.
E: Non è una sconfitta, bensì un'occasione per imparare. || No es una derrota, sino una oportunidad para aprender.
E: Qualora non fosse possibile partecipare, La preghiamo di avvisarci. || En caso de que no fuera posible asistir, le rogamos que nos avise.
X: ✗ "L'ho fatto" para "lo he conseguido" → ✓ "Ce l'ho fatta".
X: ✗ "bensì" sin negación previa → solo tras negación ("non … bensì").
X: ✗ "Me ne sono andato via" duplicado es coloquial; en escrito: "Me ne sono andato".
`),
    sec('C1', 'Glosario maestro de falsos amigos italiano ↔ español', 'Palabras que se parecen al español y significan otra cosa. Repásalas antes de cada redacción.', `
R: Comida y casa: il burro (mantequilla, no burro = asino), l'aceto (vinagre, no aceite = olio), la salsiccia (salchicha), il gambero (gamba), la camera (habitación, no cámara = macchina fotografica), il vaso (jarrón/maceta, vaso = bicchiere), la tazza (taza), il salotto (salón).
R: Personas y cuerpo: la gamba (pierna, no gamba = gambero), imbarazzata (avergonzada, no embarazada = incinta), il topo (ratón), l'autista (chófer, conductor; autista no es autista médico, que es "autistico"), la fermata (parada), caldo (caliente; caldo = brodo).
R: Verbos: salire (subir, no salir = uscire), guardare (mirar, no guardar = conservare / mettere via), subire (sufrir/padecer, no subir = salire), fermare (parar, no firmar = firmare), restare (quedarse), toccare (tocar; tocar un instrumento = suonare), prendere in giro (tomar el pelo).
R: Abstractos: la carta (el papel; la carta = lettera), il largo (ancho; largo = lungo), squisito (exquisito, ✓), la discussione (también "discusión" pero sobre todo "debate"), il compito (los deberes), lo stipendio (el sueldo), la firma (firma ✓), presto (pronto/temprano, no "presto").
T: Falsos amigos | Italiano | Significa | No significa (se dice…)
| il burro | la mantequilla | el burro (l'asino)
| l'aceto | el vinagre | el aceite (l'olio)
| la gamba | la pierna | la gamba (il gambero)
| imbarazzata | avergonzada | embarazada (incinta)
| salire | subir | salir (uscire)
| guardare | mirar | guardar (conservare)
| subire | sufrir, padecer | subir (salire)
| il topo | el ratón | el topo (la talpa)
| caldo | caliente / calor | el caldo (il brodo)
| largo | ancho | largo (lungo)
| la carta | el papel | la carta (la lettera)
| il vaso | el jarrón | el vaso (il bicchiere)
E: Sali in macchina, ti accompagno a casa. || Sube al coche, te llevo a casa.
E: Il pane con il burro e un bicchiere di latte caldo. || Pan con mantequilla y un vaso de leche caliente.
X: ✗ "Sono imbarazzata di tre mesi" → ✓ "Sono incinta di tre mesi".
X: ✗ "Esco al secondo piano" (= subo) → ✓ "Salgo al secondo piano".
X: ✗ "Guardo i documenti nel cassetto" (= guardo) → ✓ "Metto via / conservo i documenti nel cassetto".
`),
  ],
  decks: [
    deck('D1', 'Dibattito e argomentazione', vocab(`
il dibattito | i dibattiti | el debate | Il dibattito è durato due ore.
l'argomento (m.) | gli argomenti | el tema; el argumento | È un argomento molto discusso.
l'opinione (f.) | le opinioni | la opinión | Rispetto la tua opinione.
il punto di vista | i punti di vista | el punto de vista | Capisco il tuo punto di vista.
convincere | convinco, convinto | convencer | Mi hai convinto.
sostenere | sostengo, sostenuto | sostener; apoyar | Sostengo questo progetto.
opporsi a | mi oppongo, opposto | oponerse a | I cittadini si oppongono al progetto.
il vantaggio | i vantaggi | la ventaja | Il vantaggio principale è il prezzo.
lo svantaggio | gli svantaggi | la desventaja | L'unico svantaggio è il rumore.
la conseguenza | le conseguenze | la consecuencia | Questa scelta avrà delle conseguenze.
la causa | le cause | la causa | Quali sono le cause del problema?
sottolineare | sottolineo | subrayar | Vorrei sottolineare un punto.
la sfida | le sfide | el reto | È una sfida importante.
la società | le società | la sociedad; la empresa | La società cambia rapidamente.
l'ambiente (m.) | gli ambienti | el medio ambiente; el ambiente | Proteggere l'ambiente è una priorità.
il progresso | i progressi | el progreso | I progressi tecnologici sono rapidi.
tuttavia | — | sin embargo | Tuttavia, restano dei problemi.
inoltre | — | además | Inoltre, il progetto è costoso.
infatti | — | en efecto | Infatti, i dati lo confermano.
pertanto | — | por lo tanto | Pertanto, la proposta è respinta.
mettere in discussione | metto in discussione | cuestionar | Mette in discussione i nostri metodi.
`),
    ),
  ],
  writings: [
    w('A1', 'Cosa mi piace e cosa non mi piace', '50-70', 'Scrivi un messaggio al tuo corrispondente sui tuoi gusti: cibo, sport, musica.', 'Cibo; sport; musica; una domanda per lui', 'mi piace / mi piacciono; secondo me; anche a me / neanche a me'),
    w('A2', 'Città o campagna?', '90-110', 'Un amico non sa se lasciare la città per la campagna. Dagli la tua opinione.', 'Vantaggi della città; vantaggi della campagna; la tua esperienza; il tuo consiglio', 'prima, poi, infine; inoltre; quindi'),
    w('B1', 'I social network', '140-170', 'Scrivi un articolo per il giornale della tua scuola: i social network sono una cosa buona o cattiva?', 'Vantaggi; svantaggi; esempi; la tua opinione', 'da un lato… dall’altro; invece; penso che + congiuntivo; di conseguenza'),
    w('B2', 'Saggio: vietare le auto nei centri storici?', '200-240', 'Scrivi un saggio argomentativo sul divieto di circolazione delle auto nei centri storici.', 'Introduzione; argomenti a favore; argomenti contro; conclusione', 'tuttavia, eppure, infatti, pertanto; non solo … ma anche; nonostante'),
    w('C1', 'Saggio breve', '250-300', 'Saggio breve: «Il progresso tecnologico rende l’uomo più libero?» Scrivi un testo argomentativo con tesi, antitesi e sintesi.', 'Problematica; tesi; antitesi; sintesi e prospettive', 'Conectores cultos (bensì, qualora, purché, nondimeno); partículas idiomáticas; subordinadas implícitas'),
  ],
  exercises: `
fix | A1 | Mi piace i film italiani. | Mi piacciono i film italiani. | Plural: mi piacciono. |
cloze | A2 | ___ leggo il testo, poi faccio gli esercizi. (primero) | Prima | prima, poi, infine. |
fix | B1 | Secondo me sia una buona idea. | Secondo me è una buona idea. | secondo me + indicativo. |
cloze | B1 | Penso che ___ (essere) una buona idea. | sia | penso che + congiuntivo. |
choice | B2 | "Ha studiato tanto, ___ non ha passato l'esame." | eppure | Contraste inesperado: eppure. | infatti; eppure; pertanto; inoltre
fix | B2 | Ho né tempo né voglia. | Non ho né tempo né voglia. | né … né con non delante del verbo. |
cloze | B2 | ___ la misura è costosa, ma è anche inefficace. (no solo) | Non solo | non solo … ma anche. |
cloze | C1 | Non è un errore, ___ una scelta. (sino) | bensì | bensì tras negación. |
cloze | C1 | ___ non fosse possibile, ci avvisi. (en caso de que) | Qualora | qualora + congiuntivo. |
trans | C1 | "¡Lo he conseguido!" | Ce l'ho fatta! | farcela en passato prossimo. |
cloze | C1 | Quanto ci ___ ad arrivare a Roma? (tardar, tú) | metti | metterci = tardar. |
fix | C1 | Sono imbarazzata di tre mesi. | Sono incinta di tre mesi. | Falso amigo: embarazada = incinta. |
fix | C1 | Esco al terzo piano con l'ascensore. | Salgo al terzo piano con l'ascensore. | Subir = salire. |
choice | C1 | "il burro" significa… | la mantequilla | Burro (animal) = asino. | el burro; la mantequilla; la manteca de cerdo
choice | C1 | "guardare" significa… | mirar | Guardar = conservare / mettere via. | guardar; mirar; esperar
`,
})

export const ITALIAN: Course = {
  language: 'it',
  name: 'Italiano',
  reference: 'Gramática de referencia temática A1 → C1 (progresión MCER tipo Nuovo Espresso / Grammatica avanzata della lingua italiana)',
  startLevel: 'A1',
  chapters: [CAP01, CAP02, CAP03, CAP04, CAP05, CAP06, CAP07, CAP08, CAP09, CAP10],
}
