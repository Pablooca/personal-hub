/**
 * Alemán · Gramática de referencia temática (10 capítulos, apartados A1 → C1).
 * Reactivación: el plan empieza en A2; los apartados A1 sirven de repaso.
 * Las fichas y mazos ya redactados por unidades (german.sheets.ts) se reparten
 * en los capítulos donde encajan.
 */
import { chapter, deck, fromPrompt, fromSheet, sec, w, type Course, type SheetUnit } from '../../lib/languages.ts'
import { GERMAN_SHEETS } from './german.sheets.ts'

const unit = (code: string): SheetUnit => GERMAN_SHEETS.find((u) => u.code === code)!
const topic = (u: string, t: string) => unit(u).topics.find((x) => x.code === t)!
const sheet = (u: string, t: string) => topic(u, t).grammar
const words = (u: string, t: string) => topic(u, t).vocab
const theme = (u: string, t: string) => topic(u, t).theme
const mainPrompt = (u: string) => unit(u).writing
const altPrompt = (u: string, i: number) => unit(u).alternatives[i]

// =============================================================== Cap. 01
const CAP01 = chapter('Cap01', 'Fonética, ortografía y reglas de lectura', 'Leer en voz alta sin dudar, escribir sin faltas y entender por qué el alemán suena como suena.', {
  sections: [
    sec('A1', 'Alfabeto, vocales y combinaciones básicas', 'El alemán se lee casi siempre como se escribe, pero algunas letras y grupos tienen un valor fijo distinto del español.', `
R: Vocal larga ante una sola consonante, ante h o doble vocal (Name, Sohn, Meer); corta ante dos consonantes (Mann, Bett).
R: ei se lee [ai] (mein), ie se lee [i:] (Liebe), eu y äu se leen [oi] (heute, Häuser).
R: sch = [ʃ] (Schule); sp- y st- al inicio de sílaba = [ʃp], [ʃt] (Sport, Straße).
R: z = [ts] (Zeit), v = [f] en palabras alemanas (Vater), w = [v] (Wasser), j = [j] (ja).
R: El acento recae casi siempre en la primera sílaba de la raíz (ARbeit, FAmilie es excepción: Fa-MI-lie).
T: Grafía → sonido | Grafía | Sonido | Ejemplo
| ei / ai | [ai] | Bein, Mai
| ie | [i:] | vier, Brief
| eu / äu | [ɔʏ] | neu, Bäume
| ch (tras a, o, u) | [x] (jota) | Buch, acht
| ch (tras e, i, ä, ö, ü, consonante) | [ç] | ich, Milch
| -er final | [ɐ] (a débil) | Vater, Lehrer
E: Wie heißen Sie? – Ich heiße Pablo. || ¿Cómo se llama? – Me llamo Pablo.
E: Die Straße ist sehr schön. || La calle es muy bonita.
X: ✗ Leer "ie" como [ie]: "Liebe" es [li:bə], no "li-e-be".
X: ✗ Pronunciar la z como en castellano: "Zeit" es [tsait].
X: Truco para ei/ie: di la segunda letra como en inglés: ei → "I" [ai] (mein), ie → "E" [i:] (Miete).
`),
    sec('A2', 'Umlaut, endurecimiento final y mayúsculas', 'Los Umlaute cambian el significado (schon/schön) y las consonantes finales se ensordecen. Todos los sustantivos se escriben con mayúscula.', `
R: ä ≈ e abierta (Mädchen), ö = e con labios de o (schön), ü = i con labios de u (müde).
R: Auslautverhärtung: b, d, g al final de sílaba suenan p, t, k: Hund [hʊnt], Tag [ta:k], gelb [gɛlp].
R: -ig final se pronuncia [ɪç]: billig, wichtig, König.
R: Mayúscula: todos los sustantivos y los adjetivos/verbos sustantivados (das Essen, etwas Neues), el tratamiento Sie/Ihr/Ihnen.
R: ß tras vocal larga o diptongo (Straße, heißen); ss tras vocal breve (Wasser, dass, muss).
T: Pares mínimos con Umlaut | Sin Umlaut | Con Umlaut | Significados
| schon / schön | ya | bonito
| zahlen / zählen | pagar | contar
| Mutter / Mütter | madre | madres
| konnte / könnte | pudo | podría
E: Das Mädchen ist heute sehr müde. || La chica está hoy muy cansada.
E: Am Montag gehen wir essen. || El lunes vamos a comer fuera.
X: ✗ "das essen" → ✓ "das Essen": sustantivado = mayúscula.
X: ✗ "dass" con ß o "daß" (ortografía antigua) → ✓ "dass".
X: Escribir ae, oe, ue solo si el teclado no tiene Umlaut: "Mueller" = Müller.
`),
    sec('B1', 'Acento de palabra, compuestos y entonación', 'El acento distingue prefijos separables e inseparables, y los compuestos siguen reglas claras.', `
R: Compuestos: acento en el primer elemento (BAHNhof, KRANkenhaus, HAUStür).
R: Prefijos separables llevan acento (ANrufen, AUFstehen); inseparables no (beSUchen, verSTEhen, entSCHEIden).
R: Prefijos dobles (um-, über-, unter-, durch-, wieder-): acentuados = separables (UMfahren = atropellar), no acentuados = inseparables (umFAHren = rodear).
R: Entonación: descendente en afirmaciones y preguntas W; ascendente en preguntas sí/no.
R: El acento de frase cae en la información nueva: "Ich fahre MORGEN" (no hoy).
T: Prefijos dobles | Acento | Ejemplo | Significado
| UMfahren (separable) | prefijo | Er fährt das Schild um. | derribar
| umFAHren (inseparable) | raíz | Er umfährt den Stau. | rodear, esquivar
| ÜBERsetzen (sep.) | prefijo | Die Fähre setzt uns über. | cruzar (en barco)
| überSETZen (insep.) | raíz | Ich übersetze den Text. | traducir
E: Kannst du mich heute Abend ANrufen? || ¿Puedes llamarme esta noche?
E: Wir müssen den Stau umFAHren. || Tenemos que esquivar el atasco.
X: ✗ "Ich übersetze den Text über" → ✓ "Ich übersetze den Text" (inseparable).
X: ✗ Acentuar la última sílaba como en español (*Krankenhaus*): el acento va al principio.
`),
    sec('B2', 'Reglas de la coma, extranjerismos y ortografía reformada', 'La coma en alemán es gramatical (marca oraciones), no de pausa. Los extranjerismos tienen acento propio.', `
R: Coma obligatoria entre principal y subordinada (…, dass / weil / obwohl / der …) y entre oraciones principales sin und/oder.
R: Infinitivo con zu: coma obligatoria si va con um, ohne, statt, anstatt, außer, als o si depende de un sustantivo ("die Möglichkeit, ins Ausland zu gehen").
R: No va coma ante und/oder que unen principales cortas ("Ich koche und du spülst").
R: Acento en extranjerismos: -ieren (stuDIEren), -ion (InformatiON), -tät (UniversiTÄT), -ie (BiologIE), -ik (MusIK, aunque PoLItik).
R: Ortografía reformada (1996/2006): dass, Schifffahrt (tres f), Stängel, platzieren, Fotografie.
T: Coma | Caso | Ejemplo
| sí | subordinada | Ich glaube, dass er kommt.
| sí | um/ohne/statt + zu | Er ging, ohne sich zu verabschieden.
| sí | relativa | Das Buch, das ich lese, ist spannend.
| no | und entre oraciones | Sie liest und er schreibt.
E: Ich habe vergessen, dir Bescheid zu sagen. || Se me olvidó avisarte.
E: Die Universität bietet viele Informationsveranstaltungen an. || La universidad ofrece muchas sesiones informativas.
X: ✗ Omitir la coma antes de "dass" o del relativo: en alemán es un error ortográfico, no de estilo.
X: ✗ Poner coma tras un complemento inicial ("Heute, gehe ich…").
`),
    sec('C1', 'Golpe de glotis, reducciones y variantes del alemán', 'Para sonar natural y entender a hablantes reales: cómo se reduce la lengua hablada y qué cambia en Austria y Suiza.', `
R: Knacklaut (golpe de glotis) ante vocal inicial: "be|achten", "Spiegel|ei" ≠ "Spiegelei"; evita la liaison a la española.
R: Reducciones habituales del habla: haben → [ha:m], gehen → [ge:n], ist es → isses, haben wir → ham wa, eine → 'ne.
R: Austria: Jänner (enero), heuer (este año), Paradeiser (tomate), Perfekt con sein en sitzen/stehen/liegen (ich bin gesessen).
R: Suiza: no existe ß (Strasse), Velo (bici), Grüezi, merci; "parkieren" en vez de parken.
R: Escritura junta o separada: verbo + verbo separado (spazieren gehen, kennenlernen ambas válidas), sustantivo + verbo separado (Rad fahren) salvo lexicalizados (eislaufen, teilnehmen).
T: Estándar alemán / Austria / Suiza | Deutschland | Österreich | Schweiz
| enero | Januar | Jänner | Januar
| tomate | Tomate | Paradeiser | Tomate
| bicicleta | Fahrrad | Fahrrad / Radl | Velo
| calle | Straße | Straße | Strasse
E: Ham wa noch Zeit? (= Haben wir noch Zeit?) || ¿Tenemos aún tiempo?
E: Heuer fahren wir im Jänner nach Wien. || Este año vamos en enero a Viena.
X: Entender ≠ imitar: en un examen escrito usa siempre la forma estándar ("Haben wir…", "Januar").
X: ✗ "Rad-fahren", "radfahren" → ✓ "Rad fahren" (pero "das Radfahren" sustantivado junto).
`),
  ],
  decks: [deck('D1', theme('UA01', 'T01'), words('UA01', 'T01'))],
  writings: [
    w('A1', 'Ich stelle mich vor', '60-80', 'Schreiben Sie eine kurze Vorstellung für einen Sprachtandem-Partner: Name, Herkunft, Wohnort, Beruf, Sprachen und Hobbys.', 'Name und Herkunft; Wohnort und Beruf; Sprachen; Hobbys', 'Verbo en posición II; sein / haben; Fragen am Ende (W-Frage)'),
    fromPrompt('A2', mainPrompt('UA01')),
    w('C1', 'Dialekt oder Hochdeutsch?', '180-220', 'Ein Magazin für Deutschlernende fragt: Sollte man im Unterricht auch Dialekte und regionale Varianten lernen? Schreiben Sie einen Kommentar mit Beispielen aus Österreich und der Schweiz.', 'Situation und Relevanz; Vorteile regionaler Varianten; Risiken für Lernende; Ihre Position mit Begründung', 'Nominalstil (die Vermittlung von …); Konjunktiv II für Vorschläge; Konnektoren zwar … aber, sowohl … als auch; Komma bei Infinitivgruppen'),
  ],
  exercises: `
choice | A1 | ¿Cómo se pronuncia "ie" en "vier"? | [i:] | ie siempre se lee como una i larga. | [ie]; [ai]; [i:]; [e]
choice | A1 | ¿Cómo se pronuncia "ei" en "mein"? | [ai] | ei = [ai]; ie = [i:]. | [ai]; [ei]; [i:]; [e]
cloze | A2 | Das Wetter ist heute sehr sch___ (bonito). | ön | schön (bonito) lleva Umlaut; schon significa "ya". |
fix | A2 | Heute gehen wir in ein restaurant zum essen. | Heute gehen wir in ein Restaurant zum Essen. | Sustantivos y verbos sustantivados van con mayúscula. |
cloze | A2 | Ich weiß, da___ du recht hast. | ss | La conjunción "dass" se escribe con ss. |
choice | B1 | ¿Cuál es inseparable? | übersetzen (traducir) | Con acento en la raíz (überSETZen) el prefijo es inseparable. | übersetzen (traducir); anrufen; aufstehen; einkaufen
fix | B1 | Ich übersetze den Brief morgen über. | Ich übersetze den Brief morgen. | übersetzen (traducir) es inseparable: el prefijo no se separa. |
choice | B1 | ¿Dónde va el acento en "Krankenhaus"? | KRANkenhaus | En los compuestos el acento cae en el primer elemento. | KRANkenhaus; kranKENhaus; krankenHAUS
fix | B2 | Er ist gegangen ohne sich zu verabschieden. | Er ist gegangen, ohne sich zu verabschieden. | Infinitivo con ohne … zu: coma obligatoria. |
fix | B2 | Das Buch das ich lese ist spannend. | Das Buch, das ich lese, ist spannend. | Las relativas van entre comas. |
choice | B2 | ¿Dónde va el acento en "Universität"? | UniversiTÄT | El sufijo -tät lleva el acento. | UNIversität; uniVERsität; UniversiTÄT
choice | C1 | En Austria, "Jänner" significa… | enero | Austriacismo: Jänner = Januar. | enero; junio; julio; año
fix | C1 | Am Sonntag wollen wir radfahren. | Am Sonntag wollen wir Rad fahren. | Sustantivo + verbo se escribe separado (Rad fahren). |
choice | C1 | "Ham wa noch Zeit?" en alemán estándar es… | Haben wir noch Zeit? | Reducción coloquial de "haben wir". | Haben wir noch Zeit?; Hat er noch Zeit?; Habt ihr noch Zeit?
`,
})

// =============================================================== Cap. 02
const CAP02 = chapter('Cap02', 'El sintagma nominal: artículos, género, plural y determinantes', 'Acertar el artículo, el caso y el plural de cada sustantivo, y elegir bien kein, posesivos y demostrativos.', {
  sections: [
    sec('A1', 'Artículo determinado e indeterminado, nominativo y acusativo, kein', 'Cada sustantivo tiene género (der, die, das). El artículo cambia según el caso; en A1 basta con nominativo (sujeto) y acusativo (objeto directo).', `
R: Nominativo: der / die / das / die (pl.) · ein / eine / ein / — .
R: Acusativo: solo cambia el masculino: den / einen ("Ich habe einen Bruder").
R: kein niega sustantivos con artículo indefinido o sin artículo: "Ich habe keinen Hund", "Das ist kein Problem".
R: Aprende cada sustantivo con su artículo y su plural: der Tisch, die Tische.
T: Artículos en Nom. y Akk. | | Masc. | Fem. | Neutro | Plural
| Nom. | der / ein / kein | die / eine / keine | das / ein / kein | die / — / keine
| Akk. | den / einen / keinen | die / eine / keine | das / ein / kein | die / — / keine
E: Ich brauche einen Stift und eine Lampe. || Necesito un bolígrafo y una lámpara.
E: Wir haben kein Auto, aber zwei Fahrräder. || No tenemos coche, pero sí dos bicis.
X: ✗ "Ich habe nicht ein Auto" → ✓ "Ich habe kein Auto".
X: ✗ "Ich sehe der Mann" → ✓ "Ich sehe den Mann": acusativo masculino.
`),
    sec('A2', 'Dativo, posesivos y reglas de género', 'El dativo es el caso del objeto indirecto y de muchas preposiciones. Los posesivos se declinan como ein/kein.', `
R: Dativo: dem / der / dem / den + -n (pl.) · einem / einer / einem.
R: El plural en dativo añade -n al sustantivo si no termina en -n o -s: mit den Kindern, in den Häusern (pero den Autos).
R: Posesivos: mein, dein, sein, ihr, unser, euer, ihr/Ihr + terminaciones de ein/kein: "mit meiner Schwester", "meinen Vater".
R: Género por terminación: -ung, -heit, -keit, -schaft, -ion, -tät, -ie → die; -chen, -lein, -ment, -um → das; -er (agente), -ling, -ismus → der.
T: Declinación de mein | | Masc. | Fem. | Neutro | Plural
| Nom. | mein | meine | mein | meine
| Akk. | meinen | meine | mein | meine
| Dat. | meinem | meiner | meinem | meinen (+n)
E: Ich schenke meiner Mutter ein Buch. || Le regalo un libro a mi madre.
E: Die Zeitung gehört dem Nachbarn. || El periódico es del vecino.
X: ✗ "mit meine Freunde" → ✓ "mit meinen Freunden".
X: ✗ "der Mädchen" → ✓ "das Mädchen" (-chen siempre neutro, aunque sea una chica).
X: euer pierde la e al declinarse: "eure Wohnung", "euren Hund".
`),
    sec('A2', 'Tipos de plural', 'El plural alemán tiene cinco patrones principales. Hay tendencias por género que ayudan a acertar.', `
R: -e (muchos masculinos, a veces con Umlaut): der Tag → die Tage, der Stuhl → die Stühle.
R: -(e)n (casi todos los femeninos): die Frau → die Frauen, die Lampe → die Lampen.
R: -er con Umlaut (muchos neutros cortos): das Kind → die Kinder, das Haus → die Häuser.
R: — / Umlaut (masc. y neutros en -er, -el, -en): der Lehrer → die Lehrer, der Vater → die Väter.
R: -s (extranjerismos, siglas, palabras en vocal): das Auto → die Autos, das Handy → die Handys.
T: Plural | Patrón | Ejemplo | Típico de
| -e / ¨-e | der Hund → die Hunde | masculino
| -(e)n | die Tür → die Türen | femenino
| ¨-er | das Buch → die Bücher | neutro corto
| — / ¨ | der Garten → die Gärten | -er, -el, -en
| -s | das Hotel → die Hotels | extranjerismos
E: In der Wohnung gibt es drei Zimmer und zwei Bäder. || En el piso hay tres habitaciones y dos baños.
E: Die Möbel sind neu. || Los muebles son nuevos.
X: die Möbel (los muebles) solo existe en plural; un mueble = ein Möbelstück.
X: ✗ "die Kinds" → ✓ "die Kinder".
`),
    sec('B1', 'Genitivo, n-Deklination y demostrativos', 'El genitivo expresa posesión en registro estándar. Un grupo de masculinos (n-Deklination) añade -(e)n en todos los casos menos el nominativo singular.', `
R: Genitivo: des / der / des / der; masculino y neutro añaden -(e)s: des Mannes, des Kindes, des Autos.
R: Nombres propios: Annas Buch (sin apóstrofo). En la lengua hablada se usa von + dativo: das Auto von meinem Bruder.
R: n-Deklination: masculinos en -e que designan personas/animales (der Kollege, der Junge, der Löwe) y extranjerismos en -ent, -ant, -ist, -at (der Student, der Präsident, der Journalist): den/dem/des Kollegen.
R: Demostrativos: dieser, jener, jeder, mancher, welcher se declinan como der. derselbe (el mismo) declina las dos partes: denselben, demselben.
T: n-Deklination: der Kollege | Caso | Singular | Plural
| Nom. | der Kollege | die Kollegen
| Akk. | den Kollegen | die Kollegen
| Dat. | dem Kollegen | den Kollegen
| Gen. | des Kollegen | der Kollegen
E: Das Büro des Direktors ist im dritten Stock. || El despacho del director está en la tercera planta.
E: Ich habe heute mit dem neuen Kollegen gesprochen. || Hoy he hablado con el compañero nuevo.
X: ✗ "dem Student" → ✓ "dem Studenten" (n-Deklination).
X: ✗ "Anna's Buch" → ✓ "Annas Buch".
X: ✗ "dieselbe Hose wie gestern" en Akk. masc. "denselbe" → ✓ "denselben Pullover".
`),
    sec('B2', 'Ausencia de artículo, compuestos y genitivo frente a von', 'Cuándo NO se pone artículo, cómo saber el género de un compuesto y cuándo el genitivo suena natural.', `
R: Sin artículo: profesiones y nacionalidades tras sein/werden (Sie ist Ärztin), sustancias indeterminadas (Ich trinke Wasser), sentimientos y abstractos generales (Hast du Hunger? Zeit ist Geld).
R: Expresiones de cantidad sin artículo ni preposición: ein Glas Wein, eine Tasse Kaffee, zwei Kilo Äpfel.
R: Compuestos: el género y el plural los da el ÚLTIMO elemento: die Haustür (die Tür), das Wohnzimmer (das Zimmer).
R: Genitivo en escrito formal y con sustantivos con artículo/adjetivo; von + Dat. con sustantivos sin artículo y en el habla: die Preise von Lebensmitteln.
T: Genitivo o von | Registro | Ejemplo
| genitivo (estándar/escrito) | die Meinung der Experten
| von + Dat. (hablado) | die Meinung von den Experten
| von obligatorio (sin artículo) | der Verkauf von Häusern
E: Er ist Ingenieur und arbeitet als Berater. || Es ingeniero y trabaja como consultor.
E: Die Zahl der Studierenden steigt jedes Jahr. || El número de estudiantes aumenta cada año.
X: ✗ "Er ist ein Lehrer" (profesión) → ✓ "Er ist Lehrer"; con adjetivo sí: "ein guter Lehrer".
X: ✗ "das Haustür" → ✓ "die Haustür".
`),
    sec('C1', 'Masculinos mixtos, dobles plurales y dobles géneros', 'Casos que distinguen un C1: sustantivos con declinación mixta, plurales con significado distinto y palabras cuyo género cambia el sentido.', `
R: Declinación mixta (n en todos los casos + -s en genitivo): der Name → des Namens, der Buchstabe → des Buchstabens, der Gedanke → des Gedankens, der Glaube, der Wille, das Herz → des Herzens, dem Herzen.
R: Dobles plurales: die Bank → die Bänke (asientos) / die Banken (entidades); das Wort → die Wörter (sueltas) / die Worte (palabras dichas, discurso); die Mutter → die Mütter / die Muttern (tuercas).
R: Doble género: der See (lago) / die See (mar); der Leiter (jefe) / die Leiter (escalera); der Band (tomo) / das Band (cinta) / die Band (grupo); das Steuer (volante) / die Steuer (impuesto); der Teil / das Teil (pieza).
R: Aposición concuerda en caso: "mit Herrn Müller, unserem neuen Chef" (dativo).
T: Doble género | der | die / das
| See | der See = el lago | die See = el mar
| Leiter | der Leiter = el jefe | die Leiter = la escalera
| Steuer | das Steuer = el volante | die Steuer = el impuesto
| Band | der Band = el tomo | die Band = el grupo; das Band = la cinta
E: Ich kann mich nicht an seinen Namen erinnern. || No consigo acordarme de su nombre.
E: Mit diesen Worten beendete die Ministerin ihre Rede. || Con estas palabras terminó la ministra su discurso.
X: ✗ "des Names" → ✓ "des Namens".
X: ✗ "Das Wörterbuch hat 50 000 Worte" → ✓ "Wörter" (palabras sueltas).
X: Tratamiento: "Herr" es n-Deklination: "Sehr geehrter Herr Müller", pero "an Herrn Müller".
`),
  ],
  decks: [deck('D1', theme('UA02', 'T02'), words('UA02', 'T02')), deck('D2', theme('UA03', 'T02'), words('UA03', 'T02'))],
  writings: [
    w('A1', 'Mein Zimmer', '60-80', 'Beschreiben Sie Ihr Zimmer für einen neuen Mitbewohner: Was gibt es dort und was fehlt noch?', 'Möbel und Gegenstände; Farben; Was fehlt; Was Sie kaufen möchten', 'ein / eine / kein im Akkusativ; es gibt + Akkusativ; Plural de los sustantivos'),
    fromPrompt('A2', altPrompt('UA02', 0)),
    fromPrompt('B1', altPrompt('UA03', 0)),
    w('B2', 'Wohnen in der Großstadt', '160-200', 'Schreiben Sie für die Lokalzeitung einen Beitrag über die Wohnungsnot in Ihrer Stadt: Ursachen, Folgen und mögliche Lösungen.', 'Lage auf dem Wohnungsmarkt; Gründe; Folgen für Studierende und Familien; Vorschläge', 'Genitivo (die Zahl der Wohnungen); n-Deklination; sustantivos compuestos; ausencia de artículo en abstractos'),
  ],
  exercises: `
cloze | A1 | Ich habe ___ Bruder und zwei Schwestern. | einen | Acusativo masculino: einen. |
cloze | A1 | Das ist ___ Problem. (negación) | kein | kein niega el artículo indefinido neutro. |
fix | A1 | Ich habe nicht ein Auto. | Ich habe kein Auto. | Con sustantivos indefinidos se niega con kein. |
cloze | A2 | Ich fahre mit mein___ Schwester nach Berlin. | er | mit + dativo femenino: meiner. |
cloze | A2 | Wir spielen mit den Kind___. | ern | Dativo plural añade -n: den Kindern. |
choice | A2 | ¿Qué artículo lleva "Zeitung"? | die | -ung siempre femenino. | der; die; das
choice | A2 | Plural de "das Buch": | die Bücher | Neutro corto: -er con Umlaut. | die Buchs; die Buche; die Bücher; die Büchen
cloze | B1 | Das ist das Auto mein___ Vaters. | es | Genitivo masculino: meines Vaters. |
fix | B1 | Ich habe mit dem Student gesprochen. | Ich habe mit dem Studenten gesprochen. | Student sigue la n-Deklination. |
trans | B1 | Une con genitivo: das Büro / der Direktor | das Büro des Direktors | Genitivo masculino: des + -s. |
fix | B2 | Sie ist eine Ärztin und arbeitet in Köln. | Sie ist Ärztin und arbeitet in Köln. | Profesión tras sein sin artículo. |
choice | B2 | ¿Qué artículo lleva "Haustür"? | die | El último elemento (die Tür) da el género. | der; die; das
fix | C1 | Ich kann mich an seinen Name nicht erinnern. | Ich kann mich an seinen Namen nicht erinnern. | der Name: declinación mixta (den Namen, des Namens). |
choice | C1 | "die See" significa… | el mar | der See = lago; die See = mar. | el lago; el mar; el río; la orilla
choice | C1 | Plural de "Bank" (entidad financiera): | die Banken | die Bänke son asientos; die Banken, entidades. | die Bänke; die Banken; die Banks
`,
})

// =============================================================== Cap. 03
const CAP03 = chapter('Cap03', 'El adjetivo y el adverbio', 'Declinar el adjetivo sin pensar, comparar y matizar con adverbios.', {
  sections: [
    sec('A1', 'Adjetivo predicativo, intensificadores y gern', 'Tras sein, werden y bleiben el adjetivo no se declina. Con sehr, zu, ganz se matiza; gern expresa gustos.', `
R: Predicativo (sin terminación): "Das Haus ist groß", "Die Kinder sind müde".
R: Intensificadores: sehr (muy), zu (demasiado), ganz (bastante), ziemlich (bastante), nicht so (no tan).
R: gern + verbo = gustar hacer: "Ich schwimme gern"; nicht gern = no gustar.
R: Comparación de gustos: gern → lieber → am liebsten.
T: gern | Grado | Ejemplo
| gern | Ich trinke gern Tee.
| lieber | Ich trinke lieber Kaffee.
| am liebsten | Am liebsten trinke ich Wasser.
E: Die Wohnung ist schön, aber zu teuer. || El piso es bonito, pero demasiado caro.
E: Am liebsten lese ich Krimis. || Lo que más me gusta leer son novelas policiacas.
X: ✗ "Das Haus ist großes" → ✓ "Das Haus ist groß": el predicativo no se declina.
X: ✗ "Ich mag schwimmen gern" → ✓ "Ich schwimme gern" (o "Ich mag Schwimmen").
`),
    fromSheet('A2', sheet('UA02', 'T01')),
    fromSheet('B1', sheet('UA02', 'T02')),
    sec('B1', 'Comparativo y superlativo', 'El comparativo añade -er; el superlativo, -(e)st. Los monosílabos con a, o, u suelen llevar Umlaut.', `
R: Comparativo: -er + als: "Berlin ist größer als München". Igualdad: so … wie: "so groß wie".
R: Superlativo predicativo: am + -(e)sten: "Im Sommer ist es am heißesten".
R: Superlativo atributivo: artículo + -(e)st- + terminación: "der höchste Berg", "die schönste Stadt".
R: Umlaut en monosílabos frecuentes: alt → älter, jung → jünger, groß → größer, kurz → kürzer, warm → wärmer.
R: Irregulares: gut → besser → am besten; viel → mehr → am meisten; gern → lieber → am liebsten; hoch → höher → am höchsten; nah → näher → am nächsten.
T: Grados | Positivo | Comparativo | Superlativo
| klein | kleiner | am kleinsten
| alt | älter | am ältesten
| gut | besser | am besten
| viel | mehr | am meisten
| hoch | höher | am höchsten
E: Der Zug ist schneller als der Bus. || El tren es más rápido que el autobús.
E: Das ist das beste Restaurant der Stadt. || Es el mejor restaurante de la ciudad.
X: ✗ "größer wie" → ✓ "größer als" (comparativo de superioridad con als).
X: ✗ "mehr schön" → ✓ "schöner": nunca "mehr" + adjetivo.
X: mehr no se declina: "mehr Zeit", "mehr Leute".
`),
    sec('B2', 'Participios como adjetivos y adjetivos sustantivados', 'Los participios funcionan como adjetivos (con su declinación). Un adjetivo sustantivado se escribe con mayúscula y se declina igual.', `
R: Partizip I (activo, simultáneo): infinitivo + -d: "die steigenden Preise" (los precios que suben).
R: Partizip II (pasivo o terminado): "das gekochte Ei", "die gestohlene Tasche".
R: Sustantivados: der/die Bekannte, ein Bekannter, die Deutschen, ein Deutscher, der/die Angestellte, Reisende.
R: Tras etwas, nichts, viel, wenig + adjetivo neutro con mayúscula y -es: "etwas Neues", "nichts Besonderes"; tras alles → -e: "alles Gute".
T: Adjetivo sustantivado | | Masc. con der | Masc. con ein | Plural sin art.
| Nom. | der Bekannte | ein Bekannter | Bekannte
| Akk. | den Bekannten | einen Bekannten | Bekannte
| Dat. | dem Bekannten | einem Bekannten | Bekannten
E: Die wachsende Zahl der Reisenden überlastet die Bahn. || El número creciente de viajeros satura el tren.
E: Ich wünsche dir alles Gute und viel Erfolg! || ¡Te deseo todo lo mejor y mucho éxito!
X: ✗ "ein Deutsche" (hombre) → ✓ "ein Deutscher".
X: ✗ "etwas neues" → ✓ "etwas Neues".
X: Partizip I ≠ Partizip II: "die lachenden Kinder" (que ríen) / "die verlorenen Schlüssel" (perdidas).
`),
    sec('C1', 'Adverbios, partículas de grado y rección del adjetivo', 'Matices de registro: adverbios en -weise, partículas de grado y adjetivos que rigen caso o preposición.', `
R: Adverbios de comentario en -erweise: glücklicherweise, bedauerlicherweise, überraschenderweise, möglicherweise (≠ möglich).
R: Partículas de grado ordenadas: kaum < etwas < ziemlich < recht < sehr < äußerst / höchst / überaus (registro culto).
R: Adjetivos con genitivo (registro culto): sich einer Sache bewusst sein, einer Sache sicher/würdig/schuldig sein.
R: Adjetivos con dativo: jemandem ähnlich, dankbar, bekannt, behilflich, fremd, treu.
R: Adjetivos con preposición: fähig zu, bereit zu, abhängig von, interessiert an, verantwortlich für, gespannt auf.
T: Rección del adjetivo | Rige | Ejemplo
| bewusst | Gen. | Sie ist sich des Risikos bewusst.
| dankbar | Dat. | Ich bin dir sehr dankbar.
| fähig | zu | Er ist zu allem fähig.
| gespannt | auf + Akk. | Wir sind auf das Ergebnis gespannt.
E: Bedauerlicherweise ist die Veranstaltung ausgebucht. || Lamentablemente, el evento está completo.
E: Die Ergebnisse sind äußerst aufschlussreich. || Los resultados son sumamente reveladores.
X: ✗ "Sie ist sich dem Risiko bewusst" → ✓ "des Risikos" (genitivo).
X: möglich (posible) ≠ möglicherweise (posiblemente): "Das ist möglich" / "Möglicherweise kommt er".
`),
  ],
  decks: [deck('D1', theme('UA02', 'T01'), words('UA02', 'T01'))],
  writings: [
    w('A1', 'Meine Stadt', '60-80', 'Beschreiben Sie Ihre Stadt in einer kurzen Nachricht: Wie ist sie, was finden Sie schön und was nicht?', 'Größe und Lage; was schön ist; was nicht so gut ist; was Sie am liebsten machen', 'Adjetivo predicativo; sehr / zu / ganz; gern / lieber / am liebsten'),
    fromPrompt('A2', mainPrompt('UA02')),
    fromPrompt('B1', altPrompt('UA02', 1)),
    w('B2', 'Produktbewertung', '150-180', 'Schreiben Sie eine ausführliche Bewertung eines Produkts, das Sie kürzlich gekauft haben (z. B. Laptop, Laufschuhe), und vergleichen Sie es mit einem Konkurrenzprodukt.', 'Erster Eindruck; Qualität und Funktionen; Vergleich; Empfehlung', 'Comparativo y superlativo atributivo; participios como adjetivos; adjetivos sustantivados (etwas Besonderes)'),
  ],
  exercises: `
fix | A1 | Das Hotel ist sehr schönes. | Das Hotel ist sehr schön. | Adjetivo predicativo sin terminación. |
cloze | A1 | Ich trinke gern Tee, aber ___ trinke ich Kaffee. (prefiero) | lieber | gern → lieber → am liebsten. |
cloze | A2 | Wie findest du den rot___ Pullover? | en | Acusativo masculino tras artículo determinado: -en. |
cloze | A2 | Die neu___ Schuhe sind bequem. | en | Plural tras artículo: siempre -en. |
cloze | B1 | Wir haben eine hell___ Wohnung gefunden. | e | Acusativo femenino tras eine: -e. |
cloze | B1 | Das ist ein klein___ Zimmer. | es | Neutro tras ein (Nom./Akk.): -es. |
cloze | B1 | Ich trinke gern kalt___ Wasser. | es | Sin artículo, neutro acusativo: declinación fuerte -es. |
fix | B1 | Berlin ist größer wie Hamburg. | Berlin ist größer als Hamburg. | Comparativo de superioridad + als. |
cloze | B1 | Das ist der ___ Berg Deutschlands. (alto, superlativo) | höchste | hoch → höher → der höchste. |
trans | B2 | Usa un adjetivo sustantivado: Ein Mann, den ich kenne, hat angerufen. | Ein Bekannter hat angerufen. | der Bekannte / ein Bekannter. |
fix | B2 | Gibt es etwas neues? | Gibt es etwas Neues? | etwas + adjetivo sustantivado con mayúscula y -es. |
cloze | B2 | Die ___ Preise (steigen, part. I) belasten die Familien. | steigenden | Partizip I: steigend + terminación débil -en. |
fix | C1 | Sie ist sich dem Risiko bewusst. | Sie ist sich des Risikos bewusst. | bewusst rige genitivo. |
choice | C1 | ¿Qué adverbio significa "lamentablemente"? | bedauerlicherweise | Adverbios de comentario en -erweise. | bedauerlich; bedauerlicherweise; bedauert; bedauernd
`,
})

// =============================================================== Cap. 04
const CAP04 = chapter('Cap04', 'El sistema pronominal completo', 'Sustituir cualquier sintagma por el pronombre correcto y colocarlo bien en la frase.', {
  sections: [
    sec('A1', 'Pronombres personales en nominativo y acusativo', 'Los pronombres cambian según la función. El tratamiento formal Sie se escribe siempre con mayúscula.', `
R: Nominativo: ich, du, er, sie, es, wir, ihr, sie, Sie.
R: Acusativo: mich, dich, ihn, sie, es, uns, euch, sie, Sie.
R: El pronombre de 3.ª persona sigue el género gramatical: "der Tisch → er", "die Lampe → sie", "das Buch → es".
R: du/ihr con familia, amigos, niños y compañeros jóvenes; Sie con desconocidos y en contextos profesionales.
T: Pronombres | Persona | Nom. | Akk.
| 1.ª sg. | ich | mich
| 2.ª sg. | du | dich
| 3.ª sg. | er / sie / es | ihn / sie / es
| 1.ª pl. | wir | uns
| 2.ª pl. | ihr | euch
| 3.ª pl. / formal | sie / Sie | sie / Sie
E: Wo ist der Schlüssel? – Er liegt auf dem Tisch. || ¿Dónde está la llave? – Está encima de la mesa.
E: Kennst du Paul? – Ja, ich kenne ihn gut. || ¿Conoces a Paul? – Sí, lo conozco bien.
X: ✗ "Der Computer, sie ist kaputt" → ✓ "Der Computer, er ist kaputt": der → er.
X: ✗ "Ich liebe dir" → ✓ "Ich liebe dich" (acusativo).
`),
    sec('A2', 'Dativo, reflexivos y orden de los pronombres', 'El dativo es el pronombre del destinatario. Los reflexivos usan sich en 3.ª persona y en Sie.', `
R: Dativo: mir, dir, ihm, ihr, ihm, uns, euch, ihnen, Ihnen.
R: Verbos con dativo: helfen, danken, gefallen, gehören, schmecken, passen, antworten, gratulieren.
R: Reflexivo en acusativo (ich wasche mich) o en dativo si ya hay otro objeto (ich wasche mir die Hände).
R: Orden: pronombre Akk. antes que Dat. ("Ich gebe es dir"); pronombres antes que sustantivos ("Ich gebe dir das Buch").
T: Reflexivos | Persona | Akk. | Dat.
| ich | mich | mir
| du | dich | dir
| er/sie/es/man | sich | sich
| wir | uns | uns
| ihr | euch | euch
| sie / Sie | sich | sich
E: Das Kleid gefällt mir sehr. || El vestido me gusta mucho.
E: Ich putze mir jeden Abend die Zähne. || Me lavo los dientes cada noche.
X: ✗ "Ich helfe dich" → ✓ "Ich helfe dir" (helfen + dativo).
X: ✗ "Ich wasche mich die Hände" → ✓ "Ich wasche mir die Hände".
X: ✗ "Er gibt mir es" → ✓ "Er gibt es mir".
`),
    sec('B1', 'Pronombres indefinidos y demostrativos', 'man, jemand, niemand, etwas, nichts y los pronombres einer/keiner/meiner permiten no repetir el sustantivo.', `
R: man (uno, se) siempre con verbo en 3.ª sg.; Akk. einen, Dat. einem: "Das macht einen müde".
R: jemand / niemand (alguien / nadie); en Akk./Dat. pueden llevar -en/-em: "Ich habe niemanden gesehen".
R: einer / eine / eins (uno) y keiner / meiner sustituyen un sustantivo con ein/kein/mein: "Hast du einen Stift? – Ja, ich habe einen."
R: der / die / das como pronombres demostrativos (coloquial, enfático): "Kennst du den? – Den kenne ich nicht."
T: einer / keiner | | Masc. | Fem. | Neutro | Plural
| Nom. | einer | eine | eins | welche
| Akk. | einen | eine | eins | welche
| Dat. | einem | einer | einem | welchen
E: Ich brauche ein Ladekabel. Hast du eins? || Necesito un cargador. ¿Tienes uno?
E: Hier kennt man sich. || Aquí todo el mundo se conoce.
X: ✗ "Hast du ein Kabel? – Ja, ich habe ein." → ✓ "Ja, ich habe eins."
X: ✗ "Man muss, dann er bezahlt" → man no se retoma con er: "Man zahlt, und dann bekommt man…".
`),
    sec('B2', 'El pronombre es y los recíprocos', 'es tiene usos sin significado propio: sujeto impersonal, anticipador de una subordinada y relleno de la posición I.', `
R: es impersonal obligatorio: es regnet, es gibt, es geht mir gut, es klingelt.
R: es correlato: anticipa una subordinada o infinitivo: "Es freut mich, dass du kommst" (desaparece si la subordinada va delante: "Dass du kommst, freut mich").
R: es como relleno de posición I (desaparece si otro elemento la ocupa): "Es kamen viele Gäste" / "Gestern kamen viele Gäste".
R: Recíprocos: einander o sich: "Sie helfen einander / sich gegenseitig"; con preposición se une: miteinander, voneinander, aneinander.
T: es | Uso | Ejemplo
| impersonal | Es schneit seit Stunden.
| es gibt + Akk. | Es gibt einen neuen Plan.
| correlato | Ich finde es gut, dass ihr hilft.
| relleno | Es wurde lange diskutiert.
E: Es ist wichtig, regelmäßig zu wiederholen. || Es importante repasar con regularidad.
E: Wir haben lange nichts voneinander gehört. || Hace mucho que no sabemos nada el uno del otro.
X: ✗ "Gibt es einen Supermarkt?" no se omite es: "es gibt" siempre con es.
X: ✗ "Dass du kommst, freut es mich" → ✓ "Dass du kommst, freut mich".
`),
    sec('C1', 'Pronombres de registro culto y lenguaje inclusivo', 'derjenige, derselbe, selbst y los demostrativos dessen/deren aportan precisión. Además, el debate sobre el masculino genérico afecta a pronombres y sustantivos.', `
R: derjenige, der … (aquel que): "Diejenigen, die zu spät kommen, müssen warten".
R: dessen / deren como demostrativos para evitar ambigüedad: "Er traf seinen Freund und dessen Frau" (la mujer del amigo, no la suya).
R: selbst / selber (mismo): invariable; "selbst" delante = incluso: "Selbst der Chef wusste es nicht".
R: Lenguaje inclusivo: formas dobles (Studentinnen und Studenten), participios (Studierende, Lehrende) y signos (Student*innen, Student:innen), según el registro y el medio.
T: Precisión pronominal | Ambiguo | Preciso
| sein / ihr | Sie traf ihre Freundin und ihren Mann. | Sie traf ihre Freundin und deren Mann.
| er | Der Chef sprach mit dem Kunden, als er kam. | …, als dieser kam.
E: Diejenigen, die sich anmelden, bekommen ein Zertifikat. || Quienes se inscriban recibirán un certificado.
E: Die Lehrenden haben die Prüfung selbst erstellt. || El profesorado ha elaborado el examen él mismo.
X: ✗ "derjenige, wer…" → ✓ "derjenige, der…".
X: dessen/deren no llevan artículo detrás: "deren Mann", no "deren der Mann".
`),
  ],
  decks: [deck('D1', theme('UA06', 'T01'), words('UA06', 'T01'))],
  writings: [
    w('A2', 'Ein Geschenk für meine Familie', '90-120', 'Sie planen Weihnachtsgeschenke für Ihre Familie. Schreiben Sie einer Freundin: Wem schenken Sie was und warum? Was gefällt wem?', 'Eltern; Geschwister; Freunde; Ihr Budget', 'Pronombres en dativo; gefallen / gehören / passen + Dat.; orden Akk. + Dat. (ich schenke es ihr)'),
    fromPrompt('B1', mainPrompt('UA06')),
    w('B2', 'Zusammenleben im Mehrfamilienhaus', '160-190', 'Schreiben Sie für den Hausflur einen Aushang: Wie kann man rücksichtsvoll miteinander leben? Formulieren Sie Regeln und Bitten an alle Bewohner.', 'Lärm und Ruhezeiten; Müll; Treppenhaus und Keller; gemeinsames Fest', 'man / einen / einem; einander / miteinander; es como correlato (Es wäre schön, wenn …)'),
    w('C1', 'Gendergerechte Sprache', '200-240', 'Verfassen Sie einen Meinungsartikel: Sollen Universitäten und Behörden gendergerechte Sprache vorschreiben?', 'Aktuelle Praxis; Argumente dafür; Argumente dagegen; begründete Position', 'derjenige, der …; dessen / deren; formas inclusivas (Studierende, Lehrende); Nominalstil'),
  ],
  exercises: `
cloze | A1 | Kennst du den Lehrer? – Ja, ich kenne ___ gut. | ihn | Acusativo masculino: ihn. |
fix | A1 | Wo ist die Lampe? – Er steht im Flur. | Wo ist die Lampe? – Sie steht im Flur. | die Lampe → sie. |
cloze | A2 | Kannst du ___ helfen? (a mí) | mir | helfen rige dativo. |
fix | A2 | Ich wasche mich die Hände. | Ich wasche mir die Hände. | Si hay otro objeto (die Hände), el reflexivo va en dativo. |
trans | A2 | Sustituye por pronombres: Ich gebe dem Kind das Buch. | Ich gebe es ihm. | Pronombre Akk. antes que Dat. |
cloze | B1 | Ich brauche einen Stift. Hast du ___? | einen | einer → acusativo masculino einen. |
cloze | B1 | Ich habe ___ gesehen. (a nadie) | niemanden ~ niemand | niemand(en) en acusativo. |
choice | B1 | "Das macht ___ müde." (a uno) | einen | man → acusativo einen. | man; einen; einem; ihn
trans | B2 | Pon la subordinada al principio: Es freut mich, dass du kommst. | Dass du kommst, freut mich. | El correlato es desaparece. |
cloze | B2 | Die Kinder spielen gern mit___. (unos con otros) | einander | miteinander = unos con otros. |
fix | B2 | Gestern es kamen viele Gäste. | Gestern kamen viele Gäste. | es de relleno desaparece si otro elemento ocupa la posición I. |
cloze | C1 | ___, die zu spät kommen, müssen warten. (aquellos) | Diejenigen | derjenige/diejenigen + relativo. |
choice | C1 | "Sie traf ihre Freundin und ___ Mann" (el marido de la amiga) | deren | deren deshace la ambigüedad de ihr. | ihren; deren; dessen; seinen
`,
})

// =============================================================== Cap. 05
const CAP05 = chapter('Cap05', 'Preposiciones y régimen preposicional', 'Elegir la preposición y el caso correctos, y dominar los verbos con preposición fija y los compuestos da-/wo-.', {
  sections: [
    sec('A1', 'Preposiciones de tiempo y lugar básicas', 'Con unas pocas preposiciones se dice dónde y cuándo: in, an, um, am, im, nach, zu, aus.', `
R: Hora: um ("um acht Uhr"); días y partes del día: am ("am Montag", "am Abend"); meses y estaciones: im ("im Mai", "im Sommer"); años sin preposición ("2026") o "im Jahr 2026".
R: Origen: aus ("Ich komme aus Spanien"); destino ciudades/países: nach ("nach Berlin"); personas y sitios: zu ("zum Arzt").
R: Casa: zu Hause (estar) / nach Hause (ir).
R: Lugar básico: in (dentro), auf (encima), an (junto a/en la pared), bei (en casa de).
T: Tiempo | Preposición | Ejemplo
| hora | um | um 9 Uhr
| día / parte del día | am | am Freitag, am Morgen
| mes / estación | im | im Juli, im Winter
| duración | von … bis | von 9 bis 17 Uhr
E: Am Samstag fahre ich nach Hamburg. || El sábado voy a Hamburgo.
E: Ich bin heute zu Hause, morgen gehe ich zur Arbeit. || Hoy estoy en casa; mañana voy al trabajo.
X: ✗ "in Montag" → ✓ "am Montag".
X: ✗ "Ich gehe zu Hause" → ✓ "Ich gehe nach Hause".
`),
    fromSheet('A2', sheet('UA03', 'T01')),
    fromSheet('B1', sheet('UA03', 'T02')),
    fromSheet('B1', sheet('UA09', 'T01')),
    fromSheet('B1', sheet('UA09', 'T02')),
    sec('B2', 'Preposiciones de genitivo', 'En registro escrito, muchas preposiciones rigen genitivo. En el habla, wegen y trotz se oyen con dativo, pero el estándar es genitivo.', `
R: Habituales: wegen (por, a causa de), trotz (a pesar de), während (durante), statt/anstatt (en lugar de), innerhalb/außerhalb (dentro/fuera de), aufgrund (debido a).
R: Escritas: angesichts (ante), infolge (a consecuencia de), mithilfe (con ayuda de), anhand (basándose en), bezüglich / hinsichtlich (respecto a), laut (según; también dativo).
R: Si el sustantivo va sin artículo ni adjetivo en plural, se usa dativo: "wegen Bauarbeiten" (no se ve el genitivo) → "wegen der Bauarbeiten".
R: Pronombres: meinetwegen, deinetwegen, deswegen.
T: Preposiciones de genitivo | Preposición | Ejemplo | Significado
| wegen | wegen des Streiks | a causa de la huelga
| trotz | trotz des schlechten Wetters | a pesar del mal tiempo
| während | während des Studiums | durante la carrera
| innerhalb | innerhalb einer Woche | en el plazo de una semana
| aufgrund | aufgrund der hohen Kosten | debido a los altos costes
E: Aufgrund der hohen Nachfrage wurde das Konzert verlegt. || Debido a la gran demanda, el concierto se trasladó.
E: Innerhalb eines Monats müssen Sie sich anmelden. || Tiene que empadronarse en el plazo de un mes.
X: ✗ "wegen dem Regen" (coloquial) → ✓ "wegen des Regens" en un texto escrito.
X: ✗ "trotzdem des Wetters" → ✓ "trotz des Wetters" (trotzdem es adverbio).
`),
    sec('C1', 'Preposiciones cultas y pospuestas', 'Preposiciones de la prensa y el lenguaje académico, incluidas las que van detrás del sustantivo.', `
R: Pospuestas: zufolge (+ Dat.: "dem Bericht zufolge"), gegenüber (+ Dat.: "mir gegenüber"), entlang (+ Akk.: "den Fluss entlang"), halber (+ Gen.: "der Vollständigkeit halber").
R: Circumposición: um … willen (+ Gen.: "um des Friedens willen"), von … an ("von heute an").
R: Administrativas: zwecks (con el fin de), seitens (por parte de), gemäß (conforme a, + Dat.), zugunsten (a favor de), unbeschadet (sin perjuicio de).
R: Funktionsverbgefüge con preposición: zur Verfügung stehen, in Kraft treten, zum Ausdruck bringen, in Frage kommen, auf Kritik stoßen.
T: Registro culto | Preposición | Ejemplo
| zufolge (+ Dat., pospuesta) | Experten zufolge
| seitens (+ Gen.) | seitens der Regierung
| gemäß (+ Dat.) | gemäß den Vorschriften
| zwecks (+ Gen.) | zwecks besserer Planung
E: Einer Studie zufolge lernen Erwachsene Sprachen effizienter mit Spaced Repetition. || Según un estudio, los adultos aprenden idiomas con más eficacia con repaso espaciado.
E: Das neue Gesetz tritt im Januar in Kraft. || La nueva ley entra en vigor en enero.
X: ✗ "zufolge dem Bericht" → ✓ "dem Bericht zufolge" (pospuesta).
X: Funktionsverbgefüge: el verbo no se cambia por un sinónimo ("in Kraft gehen" ✗).
`),
  ],
  decks: [deck('D1', theme('UA03', 'T01'), words('UA03', 'T01')), deck('D2', theme('UA09', 'T01'), words('UA09', 'T01'))],
  writings: [
    w('A1', 'Meine Woche', '60-80', 'Schreiben Sie einem Freund, wann Sie diese Woche Zeit haben: Termine mit Tag und Uhrzeit.', 'Montag bis Mittwoch; Donnerstag und Freitag; Wochenende; Vorschlag für ein Treffen', 'am / um / im; nach / zu / zu Hause; von … bis'),
    fromPrompt('A2', mainPrompt('UA03')),
    fromPrompt('B1', mainPrompt('UA09')),
    fromPrompt('B1', altPrompt('UA03', 1)),
    w('B2', 'Bericht über eine Baustelle', '160-190', 'In Ihrer Straße wird seit Monaten gebaut. Schreiben Sie einen Bericht für die Bürgerversammlung über die Probleme und Forderungen der Anwohner.', 'Dauer und Ursache; Folgen für Anwohner und Geschäfte; bisherige Reaktionen; Forderungen', 'Preposiciones de genitivo (wegen, trotz, aufgrund, innerhalb); verbos con preposición; da-/wo-compuestos'),
    w('C1', 'Stellungnahme zu einer Studie', '200-240', 'Fassen Sie eine (fiktive) Studie über Bildschirmzeit bei Jugendlichen zusammen und nehmen Sie kritisch Stellung.', 'Ergebnisse der Studie; Methode; Kritikpunkte; eigene Bewertung', 'zufolge / laut / gemäß; seitens / hinsichtlich / angesichts; Funktionsverbgefüge (zum Ausdruck bringen, in Frage stellen)'),
  ],
  exercises: `
cloze | A1 | Der Kurs beginnt ___ 9 Uhr. | um | Hora exacta: um. |
cloze | A1 | ___ Sommer fahren wir ans Meer. | Im | Estaciones y meses: im. |
fix | A1 | Nach der Arbeit gehe ich zu Hause. | Nach der Arbeit gehe ich nach Hause. | Ir a casa: nach Hause. |
cloze | A2 | Ich fahre mit ___ Bus zur Uni. | dem | mit + dativo: mit dem Bus. |
cloze | A2 | Wir gehen durch ___ Park. | den | durch + acusativo. |
cloze | A2 | Ich wohne seit drei Jahr___ in Köln. | en | seit + dativo plural: seit drei Jahren. |
cloze | B1 | Ich lege das Buch auf ___ Tisch. | den | wohin? → acusativo. |
cloze | B1 | Das Buch liegt auf ___ Tisch. | dem | wo? → dativo. |
fix | B1 | Ich stelle die Vase auf dem Tisch. | Ich stelle die Vase auf den Tisch. | stellen = movimiento → acusativo. |
cloze | B1 | Ich warte schon seit einer Stunde ___ dich. | auf | warten auf + Akk. |
cloze | B1 | Ich interessiere mich ___ Politik. | für | sich interessieren für. |
trans | B1 | Sustituye y pregunta: Ich denke an die Prüfung. (pregunta) | Woran denkst du? | Cosa → wo(r) + preposición. |
fix | B1 | Ich freue mich auf es. | Ich freue mich darauf. | Cosa → da(r) + preposición. |
cloze | B2 | ___ des schlechten Wetters sind wir gewandert. (a pesar de) | Trotz | trotz + genitivo. |
fix | B2 | Wegen dem Streik fallen die Züge aus. | Wegen des Streiks fallen die Züge aus. | En registro estándar wegen rige genitivo. |
cloze | C1 | Dem Bericht ___ ist die Arbeitslosigkeit gesunken. (según) | zufolge | zufolge va pospuesto con dativo. |
choice | C1 | Das Gesetz tritt im Januar in ___ . | Kraft | Funktionsverbgefüge: in Kraft treten. | Kraft; Gang; Frage; Betrieb
`,
})


// =============================================================== Cap. 06
const CAP06 = chapter('Cap06', 'El verbo I: presente, imperativo, modales y perífrasis', 'Conjugar cualquier verbo en presente, dar instrucciones y matizar con modales, lassen y estructuras con zu.', {
  sections: [
    sec('A1', 'Presente regular e irregular, sein y haben', 'El presente se forma con la raíz + terminaciones. Algunos verbos fuertes cambian la vocal en du y er/sie/es.', `
R: Terminaciones: -e, -st, -t, -en, -t, -en (ich mache, du machst, er macht, wir machen, ihr macht, sie machen).
R: Raíz en -t/-d/-chn/-ffn: e de apoyo: du arbeitest, er findet, es regnet, er öffnet.
R: Cambio vocálico (solo du y er/sie/es): e → i (sprechen → du sprichst), e → ie (sehen → er sieht), a → ä (fahren → du fährst), au → äu (laufen → er läuft).
R: sein y haben son irregulares: ich bin, du bist, er ist, wir sind, ihr seid, sie sind / ich habe, du hast, er hat.
T: Presente | Persona | machen | fahren | sein | haben
| ich | mache | fahre | bin | habe
| du | machst | fährst | bist | hast
| er/sie/es | macht | fährt | ist | hat
| wir | machen | fahren | sind | haben
| ihr | macht | fahrt | seid | habt
| sie/Sie | machen | fahren | sind | haben
E: Mein Bruder spricht drei Sprachen. || Mi hermano habla tres idiomas.
E: Fährst du morgen mit dem Rad? || ¿Vas mañana en bici?
X: ✗ "er sprecht" → ✓ "er spricht".
X: ✗ "ihr fährt" → ✓ "ihr fahrt": el cambio vocálico solo afecta a du y er/sie/es.
`),
    sec('A2', 'Modales, separables e imperativo', 'Los modales llevan el infinitivo al final. Los verbos separables mandan el prefijo al final. El imperativo tiene tres formas.', `
R: Modales: können (poder, saber), müssen (tener que), dürfen (tener permiso), sollen (deber, según otro), wollen (querer), möchten (querría, desear).
R: Los modales no tienen terminación en ich y er: ich kann, er kann; ich muss, er muss; ich will, er will.
R: Separables: prefijo al final en presente (ich rufe dich an), juntos en infinitivo y subordinada (…, weil ich dich anrufe).
R: Imperativo du: raíz sin -st (Komm! Fahr! Sprich!), ihr: forma de ihr (Kommt!), Sie: Kommen Sie! Los separables: Ruf mich an!
R: nicht müssen = no hace falta; nicht dürfen = estar prohibido.
T: Modales en presente | | können | müssen | dürfen | wollen | sollen | möchten
| ich | kann | muss | darf | will | soll | möchte
| du | kannst | musst | darfst | willst | sollst | möchtest
| er/sie/es | kann | muss | darf | will | soll | möchte
| wir | können | müssen | dürfen | wollen | sollen | möchten
E: Hier darf man nicht parken. || Aquí no se puede aparcar.
E: Du musst nicht kommen, wenn du keine Zeit hast. || No hace falta que vengas si no tienes tiempo.
E: Mach bitte das Fenster zu! || ¡Cierra la ventana, por favor!
X: ✗ "Du musst nicht rauchen hier" (= no hace falta) cuando quieres prohibir → ✓ "Du darfst hier nicht rauchen".
X: ✗ "Ich kann gut Deutsch sprechen zu" → los modales nunca llevan zu.
X: ✗ "Fährst langsamer!" → ✓ "Fahr langsamer!" (imperativo sin cambio vocálico a→ä; e→i sí se mantiene: Sprich!).
`),
    sec('A2', 'Verbos inseparables y prefijos', 'Los prefijos be-, ge-, er-, ver-, zer-, ent-, emp-, miss- nunca se separan y no llevan ge- en el participio.', `
R: Inseparables: bekommen (recibir), besuchen, erklären, erzählen, verstehen, verkaufen, vergessen, entscheiden, empfehlen, gefallen.
R: Separables frecuentes: an-, auf-, aus-, ein-, mit-, vor-, zu-, zurück-, fern-, los-, weg-, statt-.
R: El prefijo cambia el significado: kommen (venir) / ankommen (llegar) / bekommen (recibir) / verkommen (degradarse).
T: Familia de stehen | Verbo | Tipo | Significado
| stehen | — | estar de pie
| aufstehen | separable | levantarse
| verstehen | inseparable | entender
| entstehen | inseparable | surgir
| bestehen | inseparable | aprobar; consistir en
E: Ich verstehe die Frage nicht. || No entiendo la pregunta.
E: Wann kommt der Zug in Berlin an? || ¿Cuándo llega el tren a Berlín?
X: ✗ "bekommen" = convertirse (falso amigo del inglés become) → significa "recibir": "Ich bekomme ein Paket".
X: ✗ "Ich stehe die Aufgabe ver" → ✓ "Ich verstehe die Aufgabe".
`),
    sec('B1', 'Infinitivo con zu, lassen, brauchen y futuro con werden', 'Tras muchos verbos, adjetivos y sustantivos el infinitivo lleva zu. lassen expresa "dejar" y "hacer que alguien haga algo".', `
R: zu + infinitivo tras verbos como versuchen, anfangen, aufhören, vergessen, hoffen, planen, vorhaben, Lust haben, Zeit haben, es ist wichtig/schwer.
R: Separables: zu entre prefijo y raíz: "anzurufen", "aufzustehen".
R: lassen + infinitivo: dejar (Lass mich schlafen!) o encargar (Ich lasse mein Auto reparieren).
R: nicht brauchen + zu = no tener que: "Du brauchst nicht zu kommen" (= du musst nicht kommen).
R: Futuro I: werden + infinitivo (planes firmes, promesas, predicciones): "Ich werde dich anrufen". Con marcador temporal se usa a menudo el presente.
T: zu + infinitivo | Tipo | Ejemplo
| verbo | Ich versuche, pünktlich zu sein.
| separable | Vergiss nicht, das Licht auszumachen.
| adjetivo | Es ist schwer, eine Wohnung zu finden.
| sustantivo | Ich habe keine Zeit, dich abzuholen.
E: Ich lasse mir die Haare schneiden. || Me corto el pelo (en la peluquería).
E: Nächstes Jahr werde ich die B2-Prüfung machen. || El año que viene haré el examen B2.
X: ✗ "Ich versuche pünktlich sein" → ✓ "Ich versuche, pünktlich zu sein".
X: ✗ "Ich lasse reparieren mein Auto" → ✓ "Ich lasse mein Auto reparieren".
X: Modales, lassen, sehen, hören, gehen, bleiben + infinitivo SIN zu: "Ich gehe einkaufen".
`),
    sec('B2', 'Funktionsverbgefüge y uso subjetivo de los modales', 'Expresiones verbo + sustantivo propias del registro formal, y modales que expresan suposición o rumor.', `
R: Funktionsverbgefüge: eine Entscheidung treffen (decidir), Kritik üben (criticar), zur Verfügung stellen (poner a disposición), in Anspruch nehmen (utilizar), Rücksicht nehmen auf (tener consideración), eine Rolle spielen, zur Sprache bringen.
R: Modal subjetivo: müssen (seguro: Er muss krank sein), dürfte (probable: Das dürfte stimmen), kann/könnte (posible), sollen (se dice que: Er soll sehr reich sein), wollen (afirma él: Er will alles gewusst haben).
R: haben + zu (obligación) y sein + zu (posibilidad/necesidad pasiva): "Ich habe noch viel zu tun", "Das Problem ist leicht zu lösen".
T: Modal subjetivo | Modal | Grado | Ejemplo
| muss | casi seguro | Sie muss schon zu Hause sein.
| dürfte | probable | Das dürfte teuer werden.
| kann / könnte | posible | Er könnte sich verspätet haben.
| soll | rumor | Der Film soll sehr gut sein.
| will | afirmación del sujeto | Er will nichts gehört haben.
E: Die Firma stellt den Mitarbeitern Laptops zur Verfügung. || La empresa pone portátiles a disposición de los empleados.
E: Der neue Chef soll sehr streng sein. || Dicen que el jefe nuevo es muy estricto.
X: ✗ "eine Entscheidung machen" → ✓ "eine Entscheidung treffen".
X: "Er soll reich sein" no es "debe ser rico" (obligación): significa "dicen que es rico".
`),
    sec('C1', 'werden de suposición, verbos con genitivo y partículas verbales ambiguas', 'Recursos verbales del registro culto: suposiciones con werden, verbos que rigen genitivo y prefijos dobles con significado distinto.', `
R: werden + infinitivo (+ wohl) = suposición en presente: "Er wird wohl im Stau stehen"; werden + infinitivo perfecto = suposición en pasado: "Sie wird den Zug verpasst haben".
R: Verbos con genitivo (escrito): gedenken (conmemorar), bedürfen (requerir), sich erinnern (arcaico), sich bedienen (servirse de), sich enthalten (abstenerse), jemanden einer Sache beschuldigen/verdächtigen.
R: Verbos de doble prefijo: durchschauen (sep. mirar a través / insep. calar a alguien), unterhalten (sep. sostener debajo / insep. entretener), wiederholen (sep. ir a buscar de nuevo / insep. repetir).
R: Perífrasis aspectuales: im Begriff sein, etwas zu tun (estar a punto); dabei sein, etwas zu tun (estar haciendo); pflegen zu (soler, culto).
T: Verbos con genitivo | Verbo | Ejemplo
| bedürfen | Das bedarf einer Erklärung.
| gedenken | Wir gedenken der Opfer.
| sich bedienen | Er bediente sich eines Tricks.
| beschuldigen | Man beschuldigt ihn des Betrugs.
E: Sie wird wohl schon abgereist sein. || Ya se habrá marchado.
E: Ich war gerade im Begriff zu gehen, als das Telefon klingelte. || Estaba a punto de irme cuando sonó el teléfono.
X: ✗ "Das bedarf eine Erklärung" → ✓ "einer Erklärung" (genitivo).
X: ✗ "Er pflegt jeden Morgen joggen" → ✓ "Er pflegt jeden Morgen zu joggen".
`),
  ],
  decks: [deck('D1', theme('UA07', 'T01'), words('UA07', 'T01')), deck('D2', theme('UA05', 'T01'), words('UA05', 'T01'))],
  writings: [
    w('A1', 'Regeln in meiner WG', '60-80', 'Schreiben Sie die Regeln für Ihre Wohngemeinschaft: Was muss, darf und soll man (nicht) machen?', 'Küche; Bad; Lärm; Gäste', 'Modales (müssen, dürfen, können); imperativo; presente irregular'),
    fromPrompt('A2', altPrompt('UA07', 0)),
    fromPrompt('B1', altPrompt('UA05', 1)),
    w('B2', 'Gerüchte im Büro', '160-190', 'In Ihrer Firma gibt es viele Gerüchte über eine Fusion. Schreiben Sie einer Kollegin, was man sich erzählt, was sicher ist und was Sie vermuten.', 'Was man hört; was offiziell ist; Ihre Vermutungen; was Sie vorschlagen', 'Modales subjetivos (soll, dürfte, muss); Funktionsverbgefüge; haben/sein + zu'),
  ],
  exercises: `
cloze | A1 | Mein Bruder ___ (sprechen) drei Sprachen. | spricht | e → i en er/sie/es. |
cloze | A1 | ___ du morgen mit dem Auto? (fahren) | Fährst | a → ä en du. |
fix | A1 | Ihr fährt zu schnell. | Ihr fahrt zu schnell. | El cambio vocálico no afecta a ihr. |
cloze | A2 | Hier ___ man nicht rauchen. (prohibido) | darf | nicht dürfen = estar prohibido. |
fix | A2 | Ich kann morgen nicht kommen zu. | Ich kann morgen nicht kommen. | Los modales llevan infinitivo sin zu. |
cloze | A2 | Wann ___ der Zug ___? (ankommen) | kommt an | Separable: kommt … an. |
choice | A2 | "Ich bekomme ein Paket" significa… | recibo un paquete | bekommen = recibir (falso amigo). | me convierto en un paquete; recibo un paquete; envío un paquete
trans | B1 | Une con zu: Ich versuche. Ich bin pünktlich. | Ich versuche, pünktlich zu sein. | Infinitivo con zu tras versuchen. |
cloze | B1 | Vergiss nicht, das Licht aus___. | zumachen | Separable: zu entre prefijo y raíz. |
cloze | B1 | Ich ___ mein Auto reparieren. (encargo) | lasse | lassen + infinitivo = encargar. |
trans | B1 | Sin müssen: Du musst nicht kommen. | Du brauchst nicht zu kommen. | nicht brauchen + zu. |
fix | B2 | Wir müssen eine Entscheidung machen. | Wir müssen eine Entscheidung treffen. | Funktionsverbgefüge: eine Entscheidung treffen. |
choice | B2 | "Der Film soll gut sein" significa… | dicen que la película es buena | sollen subjetivo = rumor. | la película debe ser buena; dicen que la película es buena; la película será buena
cloze | C1 | Das bedarf ___ Erklärung. | einer | bedürfen rige genitivo. |
trans | C1 | Suposición en pasado con werden: Wahrscheinlich hat sie den Zug verpasst. | Sie wird den Zug verpasst haben. ~ Sie wird wohl den Zug verpasst haben. | werden + infinitivo perfecto. |
`,
})

// =============================================================== Cap. 07
const CAP07 = chapter('Cap07', 'El verbo II: tiempos del pasado y del futuro', 'Elegir Perfekt, Präteritum o Plusquamperfekt según el registro y hablar del futuro con matices.', {
  sections: [
    sec('A1', 'war, hatte y Perfekt de los verbos más frecuentes', 'Para empezar a contar en pasado bastan war/hatte y el Perfekt de una docena de verbos.', `
R: sein y haben se usan en Präteritum incluso al hablar: ich war, ich hatte, wir waren, wir hatten.
R: Perfekt = haben/sein + Partizip II al final: "Ich habe gearbeitet", "Ich bin gefahren".
R: Participios imprescindibles: gemacht, gearbeitet, gekauft, gegessen, getrunken, gesehen, geschlafen, gefahren, gegangen, gekommen.
T: Pasado básico | Verbo | Pasado
| sein | ich war / wir waren
| haben | ich hatte / wir hatten
| machen | ich habe gemacht
| gehen | ich bin gegangen
| essen | ich habe gegessen
E: Gestern war ich müde und hatte keine Zeit. || Ayer estaba cansado y no tenía tiempo.
E: Am Wochenende haben wir Pizza gegessen. || El fin de semana comimos pizza.
X: ✗ "Ich habe gegangen" → ✓ "Ich bin gegangen".
X: ✗ "Ich habe müde gewesen" → ✓ "Ich war müde".
`),
    fromSheet('A2', sheet('UA04', 'T01')),
    fromSheet('B1', sheet('UA04', 'T02')),
    sec('B2', 'Futuro II, consecutio y tiempos con seit/schon', 'Expresar lo que habrá terminado, combinar tiempos correctamente y evitar calcos del español.', `
R: Futuro II: werden + Partizip II + haben/sein: "Bis Juni werde ich die Arbeit abgeschlossen haben".
R: seit / schon + presente para acciones que continúan: "Ich lerne seit neun Jahren Deutsch" (no Perfekt).
R: Perfekt con valor de futuro terminado: "Morgen um diese Zeit habe ich die Prüfung geschafft".
R: Secuencia en narración: Präteritum para la acción principal, Plusquamperfekt para lo anterior, Futur im Präteritum (würde + inf.) para lo posterior: "Er wusste, dass er sie wiedersehen würde".
T: Relaciones temporales | Relación | Estructura | Ejemplo
| anterioridad al pasado | Plusquamperfekt | Nachdem er gegessen hatte, …
| simultaneidad | Präteritum + als/während | Als ich ankam, regnete es.
| posterioridad desde el pasado | würde + Inf. | Sie ahnte, dass es schwer werden würde.
| futuro acabado | Futur II | Bald wirst du es geschafft haben.
E: Bis Ende des Jahres werde ich alle Kapitel wiederholt haben. || Para final de año habré repasado todos los capítulos.
E: Wir wohnen schon seit 2020 in Valencia. || Vivimos en Valencia desde 2020.
X: ✗ "Ich habe seit neun Jahren Deutsch gelernt" (si sigues) → ✓ "Ich lerne seit neun Jahren Deutsch".
X: ✗ "Nachdem er isst, ging er" → ✓ "Nachdem er gegessen hatte, ging er".
`),
    sec('C1', 'Series de verbos fuertes y verbos de doble conjugación', 'Para escribir con soltura en Präteritum hay que dominar las series vocálicas y los verbos que cambian de significado según sean fuertes o débiles.', `
R: Series (Ablautreihen) más frecuentes: ei–ie–ie (bleiben, blieb, geblieben), ei–i–i (reiten, ritt, geritten), ie–o–o (fliegen, flog, geflogen), i–a–u (finden, fand, gefunden), i–a–o (beginnen, begann, begonnen), e–a–o (helfen, half, geholfen), a–u–a (fahren, fuhr, gefahren), a–ie–a (schlafen, schlief, geschlafen).
R: Doble conjugación con significado distinto: hängen (hing, intransitivo / hängte, transitivo), erschrecken (erschrak, asustarse / erschreckte, asustar), bewegen (bewog, mover a alguien a / bewegte, mover), schaffen (schuf, crear / schaffte, conseguir), senden (sandte, enviar / sendete, emitir).
R: Präteritum en registro escrito incluso de verbos débiles; el Perfekt en texto escrito narrativo suena coloquial.
T: Series vocálicas | Serie | Infinitivo | Präteritum | Partizip II
| ei–ie–ie | schreiben | schrieb | geschrieben
| ie–o–o | verlieren | verlor | verloren
| i–a–u | trinken | trank | getrunken
| e–a–o | sprechen | sprach | gesprochen
| a–u–a | tragen | trug | getragen
| a–ie–a | fallen | fiel | gefallen
E: Gott schuf die Welt, und wir schafften die Prüfung. || Dios creó el mundo y nosotros aprobamos el examen.
E: Das Kind erschrak, als der Hund bellte. || El niño se asustó cuando el perro ladró.
X: ✗ "Er hing das Bild an die Wand" → ✓ "Er hängte das Bild an die Wand" (transitivo = débil).
X: ✗ "Sie schuf die Prüfung" (= la creó) cuando quieres "aprobó" → ✓ "Sie schaffte die Prüfung".
`),
  ],
  decks: [deck('D1', theme('UA04', 'T01'), words('UA04', 'T01')), deck('D2', theme('UA04', 'T02'), words('UA04', 'T02'))],
  writings: [
    w('A1', 'Mein Wochenende', '60-80', 'Erzählen Sie einer Freundin in einer Nachricht, was Sie am Wochenende gemacht haben.', 'Freitagabend; Samstag; Sonntag; wie es war', 'war / hatte; Perfekt con haben y sein'),
    fromPrompt('A2', altPrompt('UA04', 1)),
    fromPrompt('B1', mainPrompt('UA04')),
    fromPrompt('B1', altPrompt('UA04', 0)),
    w('B2', 'Rückblick und Ausblick', '170-200', 'Schreiben Sie zum Jahresende einen Blogbeitrag: Was haben Sie dieses Jahr erreicht, was war vorher geschehen, und was werden Sie bis zum nächsten Sommer geschafft haben?', 'Wichtigste Ereignisse des Jahres; was davor geschehen war; Pläne; was bis zum Sommer abgeschlossen sein wird', 'Präteritum / Plusquamperfekt; seit + presente; Futur II'),
    w('C1', 'Eine Kurzgeschichte', '220-260', 'Schreiben Sie eine Kurzgeschichte im Präteritum, die mit dem Satz beginnt: „Als sie die Tür öffnete, wusste sie, dass nichts mehr so sein würde wie vorher.“', 'Ausgangssituation; Wendepunkt; Rückblende; offenes Ende', 'Präteritum de verbos fuertes; Plusquamperfekt en la retrospección; würde + Inf. (futuro en el pasado); verbos de doble conjugación'),
  ],
  exercises: `
cloze | A1 | Gestern ___ ich sehr müde. (sein) | war | Präteritum de sein: war. |
fix | A1 | Ich habe nach Hause gegangen. | Ich bin nach Hause gegangen. | Movimiento sin objeto: sein. |
cloze | A2 | Wir ___ ans Meer gefahren. | sind | fahren (sin objeto) con sein. |
cloze | A2 | Hast du die Oma ___? (besuchen) | besucht | Inseparable: sin ge-. |
cloze | A2 | Ich habe die Rechnung schon ___. (bezahlen) | bezahlt | Inseparable be-: bezahlt. |
fix | A2 | Ich habe mein Studium gestudiert. | Ich habe mein Studium studiert. | -ieren sin ge-. |
cloze | B1 | Als Kind ___ ich Pilot werden. (wollen) | wollte | Präteritum de wollen. |
cloze | B1 | Nachdem ich gegessen ___, ging ich spazieren. | hatte | Plusquamperfekt: hatte + participio. |
trans | B1 | Pasa al Präteritum: Wir gehen ins Kino. | Wir gingen ins Kino. | gehen → ging. |
fix | B1 | Ich könnte gestern nicht kommen. | Ich konnte gestern nicht kommen. | Präteritum: konnte (könnte es Konjunktiv II). |
fix | B2 | Ich habe seit neun Jahren Deutsch gelernt und lerne immer noch. | Ich lerne seit neun Jahren Deutsch. | seit + presente para lo que continúa. |
trans | B2 | Futur II: Bis Juni schließe ich die Arbeit ab. | Bis Juni werde ich die Arbeit abgeschlossen haben. | werden + Partizip II + haben. |
cloze | C1 | Er ___ das Bild an die Wand. (hängen, transitivo) | hängte | Transitivo = débil: hängte. |
cloze | C1 | Sie ___ die Prüfung mit Bravour. (schaffen = conseguir) | schaffte | schaffen (conseguir) es débil; schuf = creó. |
choice | C1 | Präteritum de "verlieren": | verlor | Serie ie–o–o. | verlierte; verlor; verlar; verlohr
`,
})

// =============================================================== Cap. 08
const CAP08 = chapter('Cap08', 'El verbo III: Konjunktiv, pasiva y estilo indirecto', 'Ser cortés, hablar de lo irreal, describir procesos y citar a otros como en la prensa.', {
  sections: [
    sec('A1', 'möchte, hätte gern y würde gern', 'Tres fórmulas del Konjunktiv II que se usan desde el primer día para pedir y desear con cortesía.', `
R: möchte + infinitivo o sustantivo: "Ich möchte einen Kaffee", "Ich möchte bezahlen".
R: Ich hätte gern … (en tiendas y restaurantes): "Ich hätte gern ein Brötchen".
R: würde gern + infinitivo (deseo): "Ich würde gern nach Japan reisen".
T: Pedir con cortesía | Fórmula | Ejemplo
| möchte | Ich möchte zwei Tickets.
| hätte gern | Ich hätte gern die Speisekarte.
| würde gern | Wir würden gern einen Tisch reservieren.
E: Ich möchte bitte zahlen. || Quería pagar, por favor.
E: Ich würde gern besser Deutsch sprechen. || Me gustaría hablar mejor alemán.
X: ✗ "Ich will einen Kaffee" en un bar suena brusco → ✓ "Ich möchte / hätte gern einen Kaffee".
`),
    sec('A2', 'Peticiones y consejos: könnten, würden, sollte', 'Para pedir algo a desconocidos y dar consejos se usa el Konjunktiv II de los modales.', `
R: Peticiones: Könnten Sie …? / Würden Sie …? / Wäre es möglich, …?
R: Consejos: Du solltest … / Sie sollten …
R: Formas: könnte (können), sollte (sollen, sin Umlaut), wäre (sein), hätte (haben).
T: Konjunktiv II frecuente | Verbo | ich/er | du | Sie/wir
| können | könnte | könntest | könnten
| sollen | sollte | solltest | sollten
| sein | wäre | wärst | wären
| haben | hätte | hättest | hätten
E: Könnten Sie mir bitte helfen? || ¿Podría ayudarme, por favor?
E: Du solltest mehr schlafen. || Deberías dormir más.
X: ✗ "Könnten Sie mir helfen zu?" → sin zu tras modal.
`),
    fromSheet('B1', sheet('UA07', 'T01')),
    fromSheet('B1', sheet('UA07', 'T02')),
    fromSheet('B1', sheet('UA08', 'T01')),
    fromSheet('B1', sheet('UA08', 'T02')),
    sec('B2', 'Pasiva con modales en pasado y estilo indirecto estándar', 'La pasiva se combina con modales y tiempos compuestos. El estilo indirecto cotidiano usa dass y el Konjunktiv II o würde.', `
R: Pasiva + modal en Präteritum: "Das Problem musste gelöst werden". En Perfekt (doble infinitivo): "Das Problem hat gelöst werden müssen".
R: Pasiva en subordinada con modal: "…, weil das Formular unterschrieben werden muss".
R: Estilo indirecto hablado: dass + indicativo ("Er sagt, dass er krank ist") o Konjunktiv II/würde si se quiere distanciar ("Er sagt, er wäre krank").
R: Cambios: pronombres y marcadores (morgen → am nächsten Tag; hier → dort); preguntas con ob o palabra W; órdenes con sollen: "Sie sagt, ich solle/sollte warten".
T: Estilo indirecto | Directo | Indirecto (estándar)
| Er sagt: „Ich bin krank.“ | Er sagt, dass er krank ist.
| Sie fragt: „Kommst du?“ | Sie fragt, ob ich komme.
| Er fragt: „Wo wohnst du?“ | Er fragt, wo ich wohne.
| Sie sagt: „Warte!“ | Sie sagt, ich solle warten.
E: Der Antrag hätte bis Freitag eingereicht werden müssen. || La solicitud debería haberse presentado antes del viernes.
E: Mein Chef meinte, wir sollten das Projekt verschieben. || Mi jefe dijo que deberíamos aplazar el proyecto.
X: ✗ "hat gelöst werden gemusst" → ✓ "hat gelöst werden müssen".
X: ✗ "Er fragt, kommst du?" → ✓ "Er fragt, ob du kommst".
`),
    sec('C1', 'Konjunktiv I y sustitutos cultos de la pasiva', 'La prensa y los textos académicos citan con Konjunktiv I. Además, la pasiva se sustituye por estructuras más elegantes.', `
R: Konjunktiv I: raíz del infinitivo + -e, -est, -e, -en, -et, -en. En la práctica se usa sobre todo la 3.ª sg.: er habe, sie sei, er komme, sie könne, es gebe, er werde.
R: sein: ich sei, du sei(e)st, er sei, wir seien, ihr seiet, sie seien.
R: Si el Konjunktiv I coincide con el indicativo (wir haben, sie kommen), se usa el Konjunktiv II: "Sie sagten, sie hätten keine Zeit".
R: Pasado: habe/sei + Partizip II ("Der Minister sagte, er habe nichts gewusst"); futuro: werde + Inf.
R: Sustitutos de la pasiva: sich lassen + Inf. ("Das lässt sich leicht erklären"), -bar/-lich ("erklärbar", "unverzeihlich"), sein + zu ("Die Frist ist einzuhalten"), Funktionsverbgefüge pasivos (zur Diskussion stehen, Anwendung finden, in Kraft treten).
T: Konjunktiv I en la prensa | Indicativo | Konjunktiv I | Uso
| er ist | er sei | Er sagte, er sei zufrieden.
| sie hat | sie habe | Sie erklärte, sie habe gekündigt.
| es gibt | es gebe | Es hieß, es gebe keine Lösung.
| sie haben | (sie haben →) sie hätten | Sie meinten, sie hätten recht.
E: Der Sprecher erklärte, die Verhandlungen seien gescheitert. || El portavoz declaró que las negociaciones habían fracasado.
E: Diese Methode lässt sich auf andere Sprachen übertragen. || Este método puede trasladarse a otras lenguas.
X: ✗ "Er sagte, er ist gekommen" en un texto periodístico → ✓ "Er sagte, er sei gekommen".
X: ✗ "Sie sagten, sie haben keine Zeit" (ambiguo) → ✓ "sie hätten keine Zeit".
X: -bar con verbos transitivos: lösbar, machbar, trinkbar; no con intransitivos (*schlafbar).
`),
  ],
  decks: [deck('D1', theme('UA08', 'T01'), words('UA08', 'T01')), deck('D2', theme('UA08', 'T02'), words('UA08', 'T02')), deck('D3', theme('UA07', 'T02'), words('UA07', 'T02'))],
  writings: [
    w('A1', 'Im Café', '50-70', 'Schreiben Sie einen kurzen Dialog: Sie bestellen im Café Getränke und Kuchen und bezahlen.', 'Begrüßung; Bestellung; Frage nach dem Preis; Bezahlen', 'möchte; hätte gern; würde gern'),
    fromPrompt('A2', altPrompt('UA07', 0)),
    fromPrompt('B1', mainPrompt('UA07')),
    fromPrompt('B1', mainPrompt('UA08')),
    fromPrompt('B1', altPrompt('UA08', 1)),
    fromPrompt('B2', altPrompt('UA07', 1)),
    w('B2', 'Protokoll einer Besprechung', '170-200', 'Schreiben Sie das Protokoll einer Teambesprechung: Wer hat was gesagt, was muss bis wann erledigt werden?', 'Teilnehmer und Thema; Beiträge; Beschlüsse; Aufgaben mit Fristen', 'Estilo indirecto (dass, ob, sollen); pasiva con modales; pasiva en Perfekt'),
    w('C1', 'Pressemitteilung zusammenfassen', '220-260', 'Fassen Sie eine Pressekonferenz zum Thema „Vier-Tage-Woche“ für eine Zeitung zusammen. Geben Sie die Aussagen der Beteiligten im Konjunktiv I wieder und bewerten Sie sie.', 'Anlass; Aussagen der Regierung; Aussagen der Gewerkschaften und Arbeitgeber; Einordnung', 'Konjunktiv I y sustitución por Konjunktiv II; sich lassen + Inf.; adjetivos en -bar / -lich; Funktionsverbgefüge'),
  ],
  exercises: `
cloze | A1 | Ich ___ gern einen Tee. (pedir con cortesía) | hätte ~ möchte | Ich hätte gern / Ich möchte. |
cloze | A2 | ___ Sie mir bitte helfen? | Könnten ~ Würden | Konjunktiv II de cortesía. |
cloze | A2 | Du ___ mehr Wasser trinken. (consejo) | solltest | sollen → solltest. |
trans | B1 | Hipótesis: Ich habe keine Zeit. Ich lerne kein Italienisch. | Wenn ich Zeit hätte, würde ich Italienisch lernen. | Irreal de presente: hätte … würde. |
fix | B1 | Wenn ich früher gegangen hätte, hätte ich den Bus erreicht. | Wenn ich früher gegangen wäre, hätte ich den Bus erreicht. | gehen forma el pasado con sein → wäre gegangen. |
trans | B1 | Pasiva: Die Firma produziert die Teile in Polen. | Die Teile werden in Polen produziert. | werden + Partizip II. |
fix | B1 | Die Maschine ist repariert geworden. | Die Maschine ist repariert worden. | Perfekt pasivo: worden. |
cloze | B1 | Das Büro ___ montags bis 12 Uhr geöffnet. (estado) | ist | Zustandspassiv: sein + Partizip II. |
trans | B2 | Pasiva con modal: Man muss das Formular unterschreiben. | Das Formular muss unterschrieben werden. | Modal + Partizip II + werden. |
trans | B2 | Estilo indirecto: Sie fragt: „Kommst du morgen?“ | Sie fragt, ob ich morgen komme. | Pregunta sí/no → ob. |
fix | B2 | Das Problem hat gelöst werden gemusst. | Das Problem hat gelöst werden müssen. | Doble infinitivo en Perfekt. |
trans | C1 | Konjunktiv I: Der Minister sagt: „Ich bin zufrieden.“ | Der Minister sagt, er sei zufrieden. | sein → er sei. |
trans | C1 | Konjunktiv I: Sie sagte: „Es gibt keine Lösung.“ | Sie sagte, es gebe keine Lösung. | geben → es gebe. |
trans | C1 | Con sich lassen: Das kann man leicht erklären. | Das lässt sich leicht erklären. | sich lassen + Inf. sustituye a la pasiva con können. |
choice | C1 | Sustituto culto de "kann gelöst werden": | ist lösbar | -bar = que puede ser … | ist lösbar; ist löslich; wird lösend; ist gelöst
`,
})

// =============================================================== Cap. 09
const CAP09 = chapter('Cap09', 'Sintaxis de la oración simple y compuesta', 'Construir cualquier oración: posición del verbo, coordinación, todas las subordinadas y las relativas.', {
  sections: [
    sec('A1', 'Preguntas y coordinación básica', 'Dos tipos de pregunta y cuatro conjunciones que no cambian el orden.', `
R: Pregunta W: palabra interrogativa + verbo + sujeto: "Wo wohnst du?"
R: Pregunta sí/no: verbo en posición I: "Wohnst du in Madrid?" Respuesta negativa a una pregunta negativa: doch ("Kommst du nicht? – Doch!").
R: und, aber, oder, denn (posición 0): no cambian el orden.
T: Palabras interrogativas | Palabra | Significado | Ejemplo
| wer / wen / wem | quién | Wer ist das?
| was | qué | Was machst du?
| wo / wohin / woher | dónde / adónde / de dónde | Woher kommst du?
| wann / wie lange | cuándo / cuánto tiempo | Wie lange bleibst du?
| warum | por qué | Warum lernst du Deutsch?
| wie viel(e) | cuánto(s) | Wie viele Geschwister hast du?
E: Hast du keine Zeit? – Doch, ich habe Zeit. || ¿No tienes tiempo? – Sí, sí que tengo.
E: Ich bin müde, aber ich komme mit. || Estoy cansado, pero voy.
X: ✗ "Wo du wohnst?" → ✓ "Wo wohnst du?"
X: Ante una pregunta negativa, "ja" suena raro: se responde "doch".
`),
    fromSheet('A2', sheet('UA01', 'T01')),
    fromSheet('A2', sheet('UA01', 'T02')),
    fromSheet('B1', sheet('UA05', 'T01')),
    fromSheet('B1', sheet('UA05', 'T02')),
    fromSheet('B1', sheet('UA06', 'T01')),
    fromSheet('B1', sheet('UA06', 'T02')),
    sec('B2', 'Condicionales, modales y consecutivas', 'Subordinadas de nivel B2: condición con falls/sofern, modo con indem, alternativas con ohne/statt y consecuencias con sodass.', `
R: falls / sofern (en caso de que / siempre que): "Falls es regnet, bleiben wir zu Hause".
R: Condición sin wenn: verbo en posición I: "Regnet es, bleiben wir zu Hause"; con sollte: "Sollten Sie Fragen haben, rufen Sie an".
R: indem / dadurch, dass (medio): "Man lernt, indem man übt".
R: ohne dass / ohne … zu, (an)statt dass / statt … zu: "Er ging, ohne sich zu verabschieden".
R: sodass / so … dass (consecuencia), je nachdem, ob/wie (dependiendo de).
R: Ausklammerung: comparaciones y grupos largos pueden salir detrás del verbo final: "Ich habe mehr gearbeitet als du".
T: Subordinadas B2 | Conector | Ejemplo
| falls | Falls du Hilfe brauchst, sag Bescheid.
| indem | Sie spart Geld, indem sie mit dem Rad fährt.
| ohne dass | Er hat gekündigt, ohne dass jemand es wusste.
| statt … zu | Statt zu lernen, spielt er.
| sodass | Es schneite stark, sodass die Schule geschlossen blieb.
E: Sollte der Zug ausfallen, nehmen wir einen Bus. || Si el tren se cancelara, cogeríamos un autobús.
E: Je nachdem, wie das Wetter wird, gehen wir wandern oder ins Museum. || Según el tiempo que haga, iremos de ruta o al museo.
X: ✗ "indem" para tiempo (= mientras) → es instrumento ("haciendo X"); "mientras" = während.
X: ✗ "Statt lernen, …" → ✓ "Statt zu lernen, …".
`),
    sec('C1', 'Construcciones de participio y subordinadas cultas', 'Recursos de la prosa culta: oraciones de participio, relativas continuativas y concesivas con verbo inicial.', `
R: Oración de participio (sujeto implícito = sujeto principal): "In Berlin angekommen, rief er seine Mutter an" (= Als er in Berlin angekommen war, …).
R: Relativas continuativas con wo(r)-: wobei (y en ello), woraufhin (tras lo cual), weshalb/weswegen (por lo cual): "Er kam zu spät, weshalb er den Anfang verpasste".
R: Concesivas cultas: so … auch; wie … auch immer; Verbo inicial + auch: "Mag er auch reich sein, glücklich ist er nicht".
R: Infinitivo compuesto: "Er behauptet, alles gewusst zu haben" / "Sie hofft, eingeladen zu werden".
R: Orden en el Mittelfeld con estilo: el elemento nuevo o enfático, al final antes del verbo; tema (lo conocido) al principio.
T: Subordinadas cultas | Estructura | Ejemplo
| participio | Gut vorbereitet, bestand sie die Prüfung.
| weshalb | Der Server fiel aus, weshalb niemand arbeiten konnte.
| woraufhin | Er kritisierte den Plan, woraufhin die Sitzung abgebrochen wurde.
| so … auch | So sehr ich mich auch bemühte, ich schaffte es nicht.
E: Von der Kritik überrascht, zog die Regierung den Entwurf zurück. || Sorprendido por las críticas, el Gobierno retiró el proyecto.
E: Die Ergebnisse waren eindeutig, wobei einige Fragen offen blieben. || Los resultados fueron claros, si bien algunas cuestiones quedaron abiertas.
X: ✗ "Angekommen in Berlin, das Wetter war schlecht" → el sujeto del participio debe ser el de la principal.
X: ✗ "So sehr ich bemühte mich auch" → ✓ "So sehr ich mich auch bemühte, …".
`),
  ],
  decks: [deck('D1', theme('UA01', 'T02'), words('UA01', 'T02')), deck('D2', theme('UA05', 'T02'), words('UA05', 'T02')), deck('D3', theme('UA06', 'T02'), words('UA06', 'T02'))],
  writings: [
    w('A1', 'Fragen an meinen Tandempartner', '50-70', 'Schreiben Sie Ihrem neuen Tandempartner eine E-Mail mit Informationen über sich und acht Fragen an ihn.', 'Wer Sie sind; Ihre Interessen; Fragen zu Familie und Arbeit; Vorschlag für ein Treffen', 'Preguntas W y sí/no; und / aber / oder / denn'),
    fromPrompt('A2', altPrompt('UA01', 0)),
    fromPrompt('A2', altPrompt('UA01', 1)),
    fromPrompt('B1', mainPrompt('UA05')),
    fromPrompt('B1', altPrompt('UA05', 0)),
    fromPrompt('B1', altPrompt('UA06', 0)),
    fromPrompt('B1', altPrompt('UA06', 1)),
    w('B2', 'Ratgeber: So lernt man effizient', '170-200', 'Schreiben Sie für ein Studierendenmagazin einen Ratgeber: Wie lernt man effizient für Prüfungen, wenn man nebenbei arbeitet?', 'Planung; Methoden; Pausen und Motivation; typische Fehler', 'indem; falls / sofern; ohne … zu / statt … zu; sodass; condicional sin wenn'),
    w('C1', 'Ein Wendepunkt', '220-260', 'Erzählen Sie in einem literarischen Text von einem Moment, der Ihr Leben verändert hat. Verwenden Sie gehobene Satzkonstruktionen.', 'Situation vorher; der Moment; Reaktionen; Bedeutung heute', 'Oraciones de participio; weshalb / woraufhin / wobei; concesivas cultas (so … auch); infinitivo compuesto'),
  ],
  exercises: `
fix | A1 | Wo du wohnst? | Wo wohnst du? | Pregunta W: verbo en posición II. |
choice | A1 | Kommst du nicht mit? – ___, ich komme mit. | Doch | Respuesta afirmativa a una pregunta negativa. | Ja; Doch; Nein; Nicht
fix | A2 | Heute ich gehe ins Kino. | Heute gehe ich ins Kino. | Inversión tras complemento inicial. |
fix | A2 | Ich fahre nach Berlin morgen mit dem Zug. | Ich fahre morgen mit dem Zug nach Berlin. | TeKaMoLo: tiempo, modo, lugar. |
trans | A2 | Une con deshalb: Ich bin krank. Ich bleibe zu Hause. | Ich bin krank, deshalb bleibe ich zu Hause. | deshalb provoca inversión. |
trans | B1 | Une con weil: Ich bleibe zu Hause. Ich bin krank. | Ich bleibe zu Hause, weil ich krank bin. | weil: verbo al final. |
trans | B1 | Une con obwohl: Ich bin müde. Ich gehe zum Training. | Obwohl ich müde bin, gehe ich zum Training. ~ Ich gehe zum Training, obwohl ich müde bin. | obwohl: concesiva, verbo al final. |
choice | B1 | ___ ich klein war, wohnten wir in Sevilla. | Als | Hecho único en el pasado: als. | Wenn; Als; Wann; Ob
trans | B1 | Une con um … zu: Ich lerne viel. Ich will die Prüfung bestehen. | Ich lerne viel, um die Prüfung zu bestehen. | Mismo sujeto: um … zu. |
cloze | B1 | Das ist die Kollegin, ___ ich geholfen habe. | der | helfen + dativo femenino: der. |
cloze | B1 | Das ist die App, mit ___ ich arbeite. | der | mit + dativo femenino: der. |
trans | B2 | Con indem: Sie spart Geld. Sie fährt mit dem Rad. | Sie spart Geld, indem sie mit dem Rad fährt. | indem expresa el medio. |
trans | B2 | Sin wenn: Wenn Sie Fragen haben, rufen Sie an. | Sollten Sie Fragen haben, rufen Sie an. ~ Haben Sie Fragen, rufen Sie an. | Condicional con verbo inicial. |
fix | B2 | Statt lernen, spielt er Videospiele. | Statt zu lernen, spielt er Videospiele. | statt … zu + infinitivo. |
trans | C1 | Participio: Als er in Berlin angekommen war, rief er seine Mutter an. | In Berlin angekommen, rief er seine Mutter an. | Oración de participio con el mismo sujeto. |
cloze | C1 | Er kam zu spät, ___ er den Anfang verpasste. (por lo cual) | weshalb ~ weswegen | Relativa continuativa. |
`,
})

// =============================================================== Cap. 10
const CAP10 = chapter('Cap10', 'Estilo avanzado, conectores y léxico contrastivo', 'Argumentar con precisión (B2), escribir con estilo culto (C1) y evitar los falsos amigos del español.', {
  sections: [
    sec('A1', 'Opinar con frases sencillas', 'Antes de argumentar: expresar gustos, acuerdo y desacuerdo.', `
R: Ich finde … gut / schlecht / interessant. Ich glaube, … Meiner Meinung nach …
R: Acuerdo y desacuerdo: Das stimmt. / Das finde ich auch. / Das sehe ich anders.
R: Conectores básicos: und, aber, oder, denn, auch, dann.
T: Reaccionar | Función | Fórmula
| acuerdo | Ja, das stimmt. / Genau!
| desacuerdo | Nein, das finde ich nicht.
| duda | Ich weiß nicht.
E: Ich finde den Film gut, aber er ist zu lang. || La película me parece buena, pero es demasiado larga.
E: Das sehe ich anders. || Yo lo veo de otra manera.
X: ✗ "Ich bin einverstanden mit dir" no es incorrecto, pero lo natural es "Da hast du recht" / "Das finde ich auch".
`),
    sec('A2', 'Ordenar ideas: deshalb, trotzdem, zuerst, dann', 'Adverbios conectores que ocupan la posición I y provocan inversión.', `
R: Causa/consecuencia: deshalb, deswegen, darum (por eso).
R: Contraste: trotzdem (aun así), sonst (si no).
R: Orden: zuerst, dann, danach, zum Schluss / am Ende.
R: Opinión y ejemplo: zum Beispiel, außerdem (además), aber auch.
T: Adverbios conectores | Adverbio | Ejemplo
| deshalb | Es regnet, deshalb nehme ich den Bus.
| trotzdem | Es regnet, trotzdem gehe ich zu Fuß.
| außerdem | Die Wohnung ist hell, außerdem ist sie billig.
| sonst | Beeil dich, sonst verpassen wir den Zug.
E: Zuerst lese ich die Aufgabe, dann schreibe ich einen Plan. || Primero leo la tarea, luego hago un esquema.
E: Ich hatte keine Zeit, deshalb habe ich nicht angerufen. || No tuve tiempo; por eso no llamé.
X: ✗ "deshalb ich bin" → ✓ "deshalb bin ich" (inversión).
`),
    sec('B1', 'Argumentar: einerseits … andererseits y Redemittel B1', 'Estructurar una opinión con ventajas e inconvenientes.', `
R: Einerseits …, andererseits … (inversión en ambas partes).
R: Ein Vorteil / Nachteil ist, dass … · Dafür spricht, dass … · Dagegen spricht, dass …
R: Ich bin der Meinung, dass … · Ich bin dafür/dagegen, dass … · Ich halte das für (un)sinnvoll.
R: Para concluir: Zusammenfassend … · Alles in allem …
T: Estructura de opinión B1 | Parte | Fórmulas
| introducción | Heute geht es um … / Viele Menschen fragen sich, ob …
| pro | Ein Vorteil ist, dass …
| contra | Ein Nachteil ist, dass …
| conclusión | Ich bin der Meinung, dass …
E: Einerseits spart man Zeit, andererseits fehlt der Kontakt zu den Kollegen. || Por un lado se ahorra tiempo; por otro, falta el contacto con los compañeros.
E: Ich halte das für eine gute Idee. || Me parece una buena idea.
X: ✗ "Einerseits man spart Zeit" → ✓ "Einerseits spart man Zeit".
`),
    fromSheet('B2', sheet('UA10', 'T01')),
    fromSheet('B2', sheet('UA10', 'T02')),
    sec('C1', 'Linksattribute, Nominalstil y partículas modales', 'Tres marcas del alemán culto o muy natural: atributos de participio extendidos, estilo nominal y partículas que matizan la actitud del hablante.', `
R: Erweitertes Partizipialattribut (Linksattribut): toda una relativa delante del sustantivo: "die seit Jahren steigenden Mieten" (= die Mieten, die seit Jahren steigen); "der von der Regierung vorgelegte Entwurf".
R: Nominalstil: verbo → sustantivo (-ung, -en sustantivado), objeto → genitivo, sujeto → durch/von: "weil die Preise steigen" → "wegen des Anstiegs der Preise".
R: Partículas modales (habla): doch (énfasis/reproche: Komm doch mit!), ja (lo sabido: Das ist ja toll), mal (suaviza órdenes: Schau mal!), eben/halt (resignación: Das ist halt so), wohl (suposición), schon (concesión: Das ist schon richtig, aber …), denn (interés en preguntas: Was ist denn los?).
T: Verbal → Nominal | Verbalstil | Nominalstil
| weil die Preise steigen | wegen des Anstiegs der Preise
| nachdem der Vertrag unterschrieben wurde | nach der Unterzeichnung des Vertrags
| um die Qualität zu verbessern | zur Verbesserung der Qualität
| wenn man die Regeln nicht einhält | bei Nichteinhaltung der Regeln
E: Die von vielen Experten seit Langem geforderte Reform wurde endlich verabschiedet. || La reforma, reclamada desde hace tiempo por muchos expertos, fue aprobada por fin.
E: Das ist ja interessant! Erzähl doch mal! || ¡Qué interesante! ¡Cuéntame!
X: ✗ "die steigende seit Jahren Mieten" → el participio va justo delante del sustantivo: "die seit Jahren steigenden Mieten".
X: El Nominalstil es para textos académicos/administrativos; en una carta personal suena rígido.
X: Las partículas no se traducen palabra por palabra: "Komm doch!" ≈ "¡Venga, ven!".
`),
    sec('C1', 'Glosario maestro de falsos amigos alemán ↔ español', 'Palabras que parecen españolas (o inglesas) y significan otra cosa. Repásalas antes de cada redacción.', `
R: Falsos amigos con el español: aktuell (actual = de actualidad, no "real"), eventuell (quizá, posible; no "eventual" temporal), sensibel (sensible emocionalmente; "sensato" = vernünftig), konsequent (coherente, consecuente), die Konkurrenz (la competencia empresarial), das Gymnasium (instituto, no gimnasio = Fitnessstudio), die Mappe (carpeta, no mapa = Karte), das Rezept (receta médica o de cocina), die Kompetenz (competencia = capacidad).
R: Falsos amigos vía inglés: bekommen (recibir ≠ become), also (así que ≠ also), brav (bueno, obediente ≠ brave = mutig), Chef (jefe), Handy (móvil), Oldtimer (coche clásico), Beamer (proyector), Public Viewing (pantalla pública).
R: Calcos frecuentes: "Ich habe 30 Jahre" ✗ → "Ich bin 30"; "Ich habe Recht" → "Ich habe recht"; "Es gibt Leute, die…" ✓ (no "Es hat Leute" salvo en el sur).
T: Falsos amigos | Alemán | Significa | No significa
| aktuell | de actualidad, actual (reciente) | real, verdadero (= tatsächlich)
| eventuell | posiblemente | eventual (= vorübergehend)
| die Karte | el mapa, la tarjeta, la entrada | la carta (= der Brief)
| das Gymnasium | el instituto | el gimnasio (= das Fitnessstudio)
| die Mappe | la carpeta | el mapa (= die Landkarte)
| sensibel | sensible | sensato (= vernünftig)
| brav | bueno, obediente | valiente (= mutig)
| bekommen | recibir | convertirse (= werden)
| also | así que, o sea | también (= auch)
| der Rat | el consejo | la rata (= die Ratte)
E: Eventuell komme ich später. || Quizá llegue más tarde.
E: Mein Sohn geht aufs Gymnasium. || Mi hijo va al instituto.
X: ✗ "Ich bekomme müde" → ✓ "Ich werde müde".
X: ✗ "Ich habe 30 Jahre" → ✓ "Ich bin 30 (Jahre alt)".
X: ✗ "Die aktuelle Situation" está bien, pero "der aktuelle Grund" (= el motivo real) → ✓ "der eigentliche Grund".
`),
  ],
  decks: [deck('D1', theme('UA10', 'T01'), words('UA10', 'T01')), deck('D2', theme('UA10', 'T02'), words('UA10', 'T02')), deck('D3', theme('UA09', 'T02'), words('UA09', 'T02'))],
  writings: [
    w('A2', 'Stadt oder Dorf?', '100-120', 'Ein Freund überlegt, aufs Land zu ziehen. Schreiben Sie ihm Ihre Meinung mit Gründen.', 'Was für die Stadt spricht; was für das Dorf spricht; Ihre Erfahrung; Ihr Rat', 'deshalb / trotzdem / außerdem; Ich finde … / Ich glaube, dass …'),
    fromPrompt('B1', altPrompt('UA09', 1)),
    fromPrompt('B2', mainPrompt('UA10')),
    fromPrompt('B2', altPrompt('UA10', 0)),
    fromPrompt('B2', altPrompt('UA10', 1)),
    w('C1', 'Wissenschaftlicher Kurzbericht', '230-270', 'Schreiben Sie einen kurzen wissenschaftlichen Bericht über den Einsatz von Künstlicher Intelligenz im Sprachunterricht: Forschungsstand, Chancen, Risiken und Empfehlungen.', 'Einleitung und Fragestellung; Forschungsstand; Chancen und Risiken; Fazit und Empfehlungen', 'Linksattribute; Nominalstil; Konjunktiv I para citar; conectores cultos (somit, demzufolge, gleichwohl)'),
  ],
  exercises: `
choice | A1 | Respuesta de desacuerdo educado: | Das sehe ich anders. | Fórmula estándar de desacuerdo. | Das stimmt.; Das sehe ich anders.; Genau!
fix | A2 | Es regnet, deshalb ich nehme den Bus. | Es regnet, deshalb nehme ich den Bus. | deshalb ocupa la posición I: inversión. |
cloze | A2 | Beeil dich, ___ verpassen wir den Zug. (si no) | sonst | sonst = si no. |
fix | B1 | Einerseits man spart Zeit, andererseits man ist allein. | Einerseits spart man Zeit, andererseits ist man allein. | Inversión tras einerseits/andererseits. |
fix | B2 | Ich habe weder keine Zeit noch keine Lust. | Ich habe weder Zeit noch Lust. | weder … noch ya es negativo. |
cloze | B2 | ___ Kinder als auch Erwachsene nutzen das Angebot. | Sowohl | sowohl … als auch. |
fix | B2 | Je mehr ich übe, desto ich spreche besser. | Je mehr ich übe, desto besser spreche ich. | desto + comparativo + verbo. |
cloze | B2 | Die Wohnung ist ___ teuer, aber sehr zentral. | zwar | zwar … aber. |
trans | C1 | Linksattribut: die Mieten, die seit Jahren steigen | die seit Jahren steigenden Mieten | Partizip I con complementos delante del sustantivo. |
trans | C1 | Nominalstil: weil die Preise steigen | wegen des Anstiegs der Preise ~ aufgrund des Anstiegs der Preise ~ wegen der steigenden Preise | Verbo → sustantivo + genitivo. |
trans | C1 | Nominalstil: um die Qualität zu verbessern | zur Verbesserung der Qualität | um … zu → zu + sustantivo. |
choice | C1 | "Eventuell komme ich später" significa… | quizá llegue más tarde | eventuell = posiblemente. | llegaré temporalmente más tarde; quizá llegue más tarde; llegaré seguro más tarde
fix | C1 | Ich bekomme langsam müde. | Ich werde langsam müde. | bekommen = recibir; convertirse = werden. |
fix | C1 | Ich habe 45 Jahre und mein Sohn geht ins Gymnasium. | Ich bin 45 und mein Sohn geht aufs Gymnasium. ~ Ich bin 45 Jahre alt und mein Sohn geht aufs Gymnasium. | La edad va con sein; Gymnasium (instituto) con auf: aufs Gymnasium gehen. |
choice | C1 | Partícula que suaviza una orden: "Schau ___ her!" | mal | mal suaviza imperativos. | mal; ja; eben; wohl
`,
})

export const GERMAN: Course = {
  language: 'de',
  name: 'Alemán',
  reference: 'Gramática de referencia temática A1 → C1 (progresión Netzwerk neu A2–B1 y Aspekte neu B2–C1)',
  startLevel: 'A2',
  chapters: [CAP01, CAP02, CAP03, CAP04, CAP05, CAP06, CAP07, CAP08, CAP09, CAP10],
}
