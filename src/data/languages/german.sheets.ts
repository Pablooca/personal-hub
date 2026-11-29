import { vocab, type SheetUnit } from '../../lib/languages.ts'

/**
 * Alemán · Reactivación A2/B1 → B1 sólido (progresión tipo Netzwerk neu A2–B1).
 * UA01–UA04: A2 (reactivar estructuras), UA05–UA10: B1.
 */
/** Fichas y mazos fuente; los capítulos los reparten (ver german.ts). */
export const GERMAN_SHEETS: SheetUnit[] = [
  // ------------------------------------------------------------------ UA01
  {
    code: 'UA01',
    title: 'Satzbau: orden de la oración y TeKaMoLo',
    level: 'A2',
    goal: 'Colocar el verbo y los complementos sin dudar: la base de todo lo demás.',
    writing: {
      title: 'Mein typischer Tag',
      prompt: 'Beschreiben Sie einen typischen Tag in Ihrem Leben (Arbeit, Máster, Sport, Freizeit). Beginnen Sie mindestens fünf Sätze NICHT mit dem Subjekt (z. B. „Morgens…“, „Nach der Arbeit…“) und verwenden Sie in drei Sätzen die Reihenfolge Te-Ka-Mo-Lo.',
      words: [120, 150],
      points: ["Uhrzeiten und Reihenfolge des Tages", "Arbeit oder Máster und Pausen", "Sport und Freizeit am Abend", "Was am Wochenende anders ist"],
      structures: ['Inversión tras complemento inicial', 'Satzklammer con verbos separables y modales', 'TeKaMoLo en el Mittelfeld', 'Posición de nicht'],
    },
    alternatives: [
      {
        title: "Eine Reise mit Hindernissen",
        prompt: "Sie sind mit dem Zug zu einer Konferenz gefahren und alles ist schiefgegangen. Schreiben Sie einer Kollegin eine E-Mail: Was ist passiert, wie sind Sie trotzdem angekommen und was machen Sie das nächste Mal anders?",
        words: [120, 150],
        points: ["Verspätung oder Ausfall des Zuges", "Umsteigen und verpasster Anschluss", "Ankunft und erste Eindrücke", "Tipp für die nächste Reise"],
        structures: ["TeKaMoLo (morgen wegen … mit … nach …)", "Inversión tras complemento inicial", "Posición de nicht", "Pronombres de objeto: es ihm / sie mir"],
      },
      {
        title: "Ein Wochenende in meiner Stadt",
        prompt: "Ein deutscher Freund besucht Sie ein Wochenende lang. Schreiben Sie ihm das Programm: wann, warum, wie und wo Sie was machen wollen.",
        words: [110, 140],
        points: ["Freitagabend: Ankunft und Abendessen", "Samstag: Sehenswürdigkeiten", "Sonntag: Ausflug", "Praktische Hinweise (Verkehr, Kleidung)"],
        structures: ["TeKaMoLo", "Satzklammer con modales (wollen, können)", "Verbos separables (abholen, ankommen)", "Conectores deshalb / trotzdem / denn"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'El verbo en segunda posición y la Satzklammer',
        theme: 'Alltag und Tagesablauf',
        grammar: {
          title: 'Verbo en posición II, inversión y Satzklammer',
          intro: 'En la oración principal alemana el verbo conjugado ocupa SIEMPRE la segunda posición. Lo que va delante puede ser el sujeto u otro elemento; si no es el sujeto, este pasa detrás del verbo (inversión). Las otras partes del verbo se van al final y forman un "paréntesis" (Satzklammer).',
          rules: [
            'Posición I: un solo elemento (puede ser largo: "Am Montagmorgen um sieben Uhr"). Posición II: verbo conjugado.',
            'Si la posición I no es el sujeto, el sujeto va justo detrás del verbo: "Heute gehe ich ins Kino."',
            'Satzklammer: verbo conjugado en II + infinitivo, participio o prefijo separable al final ("Ich stehe um sechs Uhr auf.").',
            'Preguntas W: palabra interrogativa en I y verbo en II. Preguntas sí/no: verbo en I.',
            'Las conjunciones und, aber, oder, denn, sondern (ADUSO) ocupan la "posición 0": no cambian el orden.',
          ],
          tables: [
            {
              title: 'Esquema de la oración principal',
              head: ['Posición I', 'II (verbo)', 'Mittelfeld', 'Final (Satzende)'],
              rows: [
                ['Ich', 'stehe', 'jeden Tag um 6 Uhr', 'auf.'],
                ['Jeden Tag', 'stehe', 'ich um 6 Uhr', 'auf.'],
                ['Morgen', 'muss', 'ich früh', 'arbeiten.'],
                ['Gestern', 'habe', 'ich lange', 'geschlafen.'],
                ['Wann', 'fängt', 'der Kurs', 'an?'],
              ],
            },
            {
              title: 'Posición 0 frente a adverbios conectores',
              head: ['Tipo', 'Ejemplo', 'Orden'],
              rows: [
                ['und / aber / oder / denn / sondern', 'Ich bin müde, aber ich lerne noch.', 'sujeto + verbo'],
                ['deshalb / trotzdem / dann / danach', 'Ich bin müde, trotzdem lerne ich noch.', 'verbo + sujeto (inversión)'],
              ],
            },
          ],
          examples: [
            ['Nach dem Frühstück fahre ich mit dem Rad zur Arbeit.', 'Después del desayuno voy en bici al trabajo.'],
            ['Am Wochenende kann ich endlich ausschlafen.', 'El fin de semana por fin puedo dormir hasta tarde.'],
            ['Ruf mich bitte heute Abend an!', '¡Llámame esta noche, por favor!'],
            ['Ich trinke keinen Kaffee, denn ich schlafe sonst schlecht.', 'No bebo café, porque si no duermo mal.'],
          ],
          traps: [
            '✗ "Heute ich gehe ins Kino" → ✓ "Heute gehe ich ins Kino". Tras un complemento inicial NUNCA va el sujeto antes del verbo.',
            '✗ "Ich aufstehe um sechs" → ✓ "Ich stehe um sechs auf". El prefijo separable va al final.',
            'denn (posición 0) ≠ deshalb (posición I): "…, denn ich bin müde" pero "…, deshalb bin ich müde".',
            'Con dos verbos, solo uno está conjugado en II; el otro, al final en infinitivo: "Ich will heute nicht kochen."',
          ],
        },
        vocab: vocab(`
aufstehen | stand auf, ist aufgestanden | levantarse | Ich stehe unter der Woche um halb sieben auf.
sich anziehen | zog an, hat sich angezogen | vestirse | Nach dem Duschen ziehe ich mich schnell an.
frühstücken | frühstückte, hat gefrühstückt | desayunar | Am Wochenende frühstücken wir immer zusammen.
der Alltag | — (sin plural) | el día a día | Im Alltag habe ich wenig Zeit für Hobbys.
der Feierabend | die Feierabende | el fin de la jornada laboral | Nach Feierabend gehe ich oft joggen.
die Gewohnheit | die Gewohnheiten | la costumbre | Früh aufstehen ist eine gute Gewohnheit.
pünktlich | — | puntual | Der Zug war heute ausnahmsweise pünktlich.
sich beeilen | beeilte sich, hat sich beeilt | darse prisa | Beeil dich, sonst verpassen wir den Bus!
erledigen | erledigte, hat erledigt | hacer, despachar (tareas) | Ich muss heute noch viele Dinge erledigen.
der Termin | die Termine | la cita | Ich habe morgen einen Termin beim Arzt.
einkaufen | kaufte ein, hat eingekauft | hacer la compra | Samstags kaufe ich auf dem Markt ein.
die Pause | die Pausen | el descanso | In der Pause trinke ich einen Tee.
ausschlafen | schlief aus, hat ausgeschlafen | dormir hasta tarde | Sonntags kann ich endlich ausschlafen.
der Wecker | die Wecker | el despertador | Mein Wecker klingelt jeden Tag um sechs.
regelmäßig | — | regularmente | Ich mache regelmäßig Sport.
unter der Woche | — | entre semana | Unter der Woche koche ich selten.
abwaschen | wusch ab, hat abgewaschen | fregar los platos | Wer wäscht heute ab?
sich ausruhen | ruhte sich aus, hat sich ausgeruht | descansar | Am Abend ruhe ich mich auf dem Sofa aus.
die Verabredung | die Verabredungen | la cita, el quedar con alguien | Ich habe heute Abend eine Verabredung mit Freunden.
der Haushalt | die Haushalte | las tareas de casa | Wir teilen uns die Arbeit im Haushalt.
`),
      },
      {
        code: 'T02',
        title: 'El Mittelfeld: TeKaMoLo, objetos y nicht',
        theme: 'Reisen und Verkehr',
        grammar: {
          title: 'TeKaMoLo, orden de los objetos y posición de nicht',
          intro: 'En el centro de la oración (Mittelfeld) los complementos circunstanciales siguen el orden Temporal – Kausal – Modal – Lokal. Los objetos y "nicht" también tienen su sitio fijo.',
          rules: [
            'TeKaMoLo: wann? → warum? → wie? → wo/wohin?: "Ich fahre morgen (Te) wegen des Streiks (Ka) mit dem Auto (Mo) nach Berlin (Lo)."',
            'Dos objetos sustantivos: Dativo antes que Acusativo ("Ich gebe dem Kunden das Ticket").',
            'Si el Acusativo es pronombre, va antes que el Dativo ("Ich gebe es dem Kunden" / "Ich gebe es ihm").',
            'Los pronombres van al principio del Mittelfeld, justo después del verbo (o del sujeto invertido).',
            'nicht niega la frase entera: va lo más al final posible, pero ANTES del segundo verbo, del prefijo y de los complementos de lugar/dirección ("Ich fahre heute nicht nach Hause").',
            'nicht niega un elemento concreto: va justo delante de ese elemento ("Nicht ich habe das gesagt, sondern er").',
          ],
          tables: [
            {
              title: 'TeKaMoLo',
              head: ['Temporal (wann?)', 'Kausal (warum?)', 'Modal (wie?)', 'Lokal (wo? wohin?)'],
              rows: [
                ['am Freitag', 'wegen der Arbeit', 'mit dem Zug', 'nach Hamburg'],
                ['jeden Morgen', 'aus Gewohnheit', 'zu Fuß', 'zur Uni'],
                ['nächste Woche', 'trotz des Wetters', 'allein', 'in die Berge'],
              ],
            },
            {
              title: 'Orden de los objetos',
              head: ['Caso', 'Orden', 'Ejemplo'],
              rows: [
                ['dos sustantivos', 'Dat + Akk', 'Ich zeige dem Gast das Zimmer.'],
                ['Akk pronombre', 'Akk + Dat', 'Ich zeige es dem Gast.'],
                ['dos pronombres', 'Akk + Dat', 'Ich zeige es ihm.'],
              ],
            },
          ],
          examples: [
            ['Wir sind letzten Sommer wegen der hohen Preise mit dem Nachtzug nach Wien gefahren.', 'El verano pasado, por los precios altos, fuimos en tren nocturno a Viena.'],
            ['Kannst du mir die Fahrkarte schicken? – Ja, ich schicke sie dir gleich.', '¿Me puedes mandar el billete? – Sí, te lo mando ahora.'],
            ['Der Flug fällt heute leider nicht aus.', 'Por desgracia el vuelo hoy no se cancela.'],
            ['Ich habe meinen Koffer nicht gefunden.', 'No he encontrado mi maleta.'],
          ],
          traps: [
            '✗ "Ich fahre nach Berlin morgen" → ✓ "Ich fahre morgen nach Berlin". El lugar va al final del Mittelfeld.',
            '✗ "Ich gebe ihm es" → ✓ "Ich gebe es ihm". Pronombre de acusativo antes que el de dativo.',
            '✗ "Ich komme nicht mit morgen" → ✓ "Ich komme morgen nicht mit". nicht va delante del prefijo, no detrás del tiempo.',
            'kein niega sustantivos con artículo indefinido o sin artículo ("Ich habe kein Ticket"); nicht niega verbos, adjetivos y sustantivos con artículo determinado.',
          ],
        },
        vocab: vocab(`
die Fahrkarte | die Fahrkarten | el billete | Die Fahrkarte kann man auch am Automaten kaufen.
umsteigen | stieg um, ist umgestiegen | hacer transbordo | In Frankfurt müssen wir umsteigen.
die Verspätung | die Verspätungen | el retraso | Der ICE hat zwanzig Minuten Verspätung.
der Anschluss | die Anschlüsse | la conexión (de tren) | Wegen der Verspätung habe ich meinen Anschluss verpasst.
verpassen | verpasste, hat verpasst | perder (un tren, una ocasión) | Beeil dich, sonst verpassen wir den Flug!
das Gleis | die Gleise | la vía, el andén | Der Zug nach München fährt von Gleis 7 ab.
abfahren | fuhr ab, ist abgefahren | salir (un vehículo) | Der Bus fährt in fünf Minuten ab.
die Abfahrt | die Abfahrten | la salida | Die Abfahrt verschiebt sich um eine halbe Stunde.
die Ankunft | die Ankünfte | la llegada | Bei der Ankunft hat es geregnet.
der Fahrplan | die Fahrpläne | el horario (de transporte) | Laut Fahrplan kommt die S-Bahn um 8:12.
die Unterkunft | die Unterkünfte | el alojamiento | Wir suchen noch eine günstige Unterkunft.
buchen | buchte, hat gebucht | reservar | Ich habe das Hotel online gebucht.
der Koffer | die Koffer | la maleta | Mein Koffer ist zu schwer für das Handgepäck.
das Gepäck | — (sin plural) | el equipaje | Das Gepäck können Sie hier abgeben.
die Sehenswürdigkeit | die Sehenswürdigkeiten | el lugar de interés | Der Kölner Dom ist eine berühmte Sehenswürdigkeit.
der Stau | die Staus | el atasco | Auf der Autobahn gab es einen langen Stau.
ausfallen | fiel aus, ist ausgefallen | cancelarse, suspenderse | Wegen des Streiks fallen heute viele Züge aus.
die Reiseversicherung | die Reiseversicherungen | el seguro de viaje | Hast du eine Reiseversicherung abgeschlossen?
der Ausweis | die Ausweise | el documento de identidad | Bitte zeigen Sie Ihren Ausweis.
unterwegs | — | de camino, de viaje | Ich bin gerade unterwegs und rufe dich später an.
`),
      },
    ],
  },

  // ------------------------------------------------------------------ UA02
  {
    code: 'UA02',
    title: 'Adjektivdeklination: declinación del adjetivo',
    level: 'A2',
    goal: 'Elegir la terminación del adjetivo sin pensar: débil, mixta o fuerte según lo que lleve delante.',
    writing: {
      title: 'Meine Traumwohnung',
      prompt: 'Beschreiben Sie Ihre Traumwohnung und die Kleidung, die Sie am liebsten tragen. Verwenden Sie mindestens zwölf Adjektive vor Nomen: vier nach bestimmtem Artikel, vier nach ein/kein/mein und vier ohne Artikel.',
      words: [120, 160],
      points: ["Lage, Größe und Zimmer der Wohnung", "Möbel und Farben", "Lieblingskleidung und Stil", "Was auf keinen Fall fehlen darf"],
      structures: ['Declinación débil (der/die/das)', 'Declinación mixta (ein/kein/mein)', 'Declinación fuerte (sin artículo)', 'Comparativo y superlativo como atributo'],
    },
    alternatives: [
      {
        title: "Wohnungsanzeige",
        prompt: "Sie ziehen aus und suchen einen Nachmieter für Ihre Wohnung. Schreiben Sie eine Anzeige und eine E-Mail an eine Interessentin mit allen Details.",
        words: [110, 140],
        points: ["Lage und Verkehrsanbindung", "Zimmer, Küche, Bad, Balkon", "Miete, Nebenkosten, Kaution", "Besichtigungstermin vorschlagen"],
        structures: ["Declinación fuerte (sin artículo: helle Küche)", "Declinación mixta (ein großer Balkon)", "Declinación débil (die neue Küche)", "Comparativo como atributo (eine größere Wohnung)"],
      },
      {
        title: "Ein Outfit für einen besonderen Anlass",
        prompt: "Sie sind zu einer Hochzeit in Deutschland eingeladen. Beschreiben Sie in einem Blogbeitrag, was Sie anziehen werden, warum, und vergleichen Sie es mit dem, was man in Spanien tragen würde.",
        words: [120, 150],
        points: ["Anlass und Dresscode", "Kleidungsstücke mit Farben und Materialien", "Einkauf und Anprobe", "Vergleich Spanien – Deutschland"],
        structures: ["Las tres declinaciones", "Adjetivos tras dieser / jeder / welcher", "Varios adjetivos seguidos", "stehen / passen + Dativ"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'Declinación débil (tras artículo determinado)',
        theme: 'Kleidung und Aussehen',
        grammar: {
          title: 'Adjetivo tras der, die, das, dieser, jeder, welcher, alle',
          intro: 'Cuando el artículo ya muestra claramente el caso y el género, el adjetivo solo necesita una terminación "débil": -e o -en.',
          rules: [
            'Terminación -e: nominativo singular (los tres géneros) y acusativo singular femenino y neutro.',
            'Terminación -en: todo lo demás (acusativo masculino, dativo, genitivo y TODO el plural).',
            'Siguen este modelo: der/die/das, dieser, jener, jeder, welcher, mancher, solcher, alle (plural), beide.',
            'Truco "la ballena": en la tabla, las -e forman un bloque en la esquina superior izquierda; el resto es -en.',
          ],
          tables: [
            {
              title: 'Declinación débil',
              head: ['', 'Masculino', 'Femenino', 'Neutro', 'Plural'],
              rows: [
                ['Nom.', 'der blaue Mantel', 'die rote Jacke', 'das weiße Hemd', 'die neuen Schuhe'],
                ['Akk.', 'den blauen Mantel', 'die rote Jacke', 'das weiße Hemd', 'die neuen Schuhe'],
                ['Dat.', 'dem blauen Mantel', 'der roten Jacke', 'dem weißen Hemd', 'den neuen Schuhen'],
                ['Gen.', 'des blauen Mantels', 'der roten Jacke', 'des weißen Hemdes', 'der neuen Schuhe'],
              ],
            },
          ],
          examples: [
            ['Wie findest du den grauen Pullover?', '¿Qué te parece el jersey gris?'],
            ['Ich nehme die schwarze Hose und das gestreifte Hemd.', 'Me llevo el pantalón negro y la camisa de rayas.'],
            ['Mit diesen bequemen Schuhen kann ich stundenlang laufen.', 'Con estos zapatos cómodos puedo andar horas.'],
            ['Alle eleganten Kleider sind heute reduziert.', 'Todos los vestidos elegantes están rebajados hoy.'],
          ],
          traps: [
            '✗ "den blaue Mantel" → ✓ "den blauen Mantel": el acusativo masculino ya es -en.',
            'Plural tras artículo: siempre -en ("die neuen Schuhe"), incluso en nominativo.',
            'Adjetivos en -el/-er pierden la e: dunkel → die dunkle Jacke; teuer → das teure Kleid.',
            'Adjetivos de color invariables (lila, rosa, beige) no se declinan en registro cuidado: "das rosa Hemd".',
          ],
        },
        vocab: vocab(`
der Mantel | die Mäntel | el abrigo | Im Winter brauche ich einen warmen Mantel.
die Jacke | die Jacken | la chaqueta | Die rote Jacke steht dir sehr gut.
das Hemd | die Hemden | la camisa | Zum Vorstellungsgespräch trage ich ein weißes Hemd.
die Hose | die Hosen | el pantalón | Diese Hose ist mir zu eng.
der Rock | die Röcke | la falda | Sie trägt einen kurzen Rock.
das Kleid | die Kleider | el vestido | Für die Hochzeit kauft sie ein elegantes Kleid.
der Pullover | die Pullover | el jersey | Der graue Pullover ist aus Wolle.
die Größe | die Größen | la talla | Haben Sie diese Schuhe auch in Größe 43?
anprobieren | probierte an, hat anprobiert | probarse (ropa) | Kann ich die Jacke mal anprobieren?
passen (+ Dat.) | passte, hat gepasst | quedar bien (de talla) | Die Hose passt mir leider nicht.
stehen (+ Dat.) | stand, hat gestanden | sentar bien (estéticamente) | Blau steht dir wirklich gut.
gestreift | — | de rayas | Er trägt ein gestreiftes Hemd.
kariert | — | de cuadros | Ich mag karierte Hemden.
bequem | — | cómodo | Diese Schuhe sind sehr bequem.
eng | — | estrecho, ajustado | Der Rock ist mir zu eng.
die Umkleidekabine | die Umkleidekabinen | el probador | Die Umkleidekabinen sind dort hinten.
das Aussehen | — (sin plural) | el aspecto físico | Das Aussehen ist nicht das Wichtigste.
lockig | — | rizado | Meine Schwester hat lange, lockige Haare.
schick | — | elegante, arreglado | Heute Abend ziehen wir uns schick an.
umtauschen | tauschte um, hat umgetauscht | cambiar (un producto) | Kann ich den Pullover umtauschen, wenn er nicht passt?
`),
      },
      {
        code: 'T02',
        title: 'Declinación mixta y fuerte',
        theme: 'Wohnen und Einrichtung',
        grammar: {
          title: 'Adjetivo tras ein/kein/mein (mixta) y sin artículo (fuerte)',
          intro: 'Si el artículo no muestra el género (ein, kein, mein… en tres casos) o no hay artículo, el adjetivo "toma el relevo" y lleva la terminación que tendría el artículo determinado.',
          rules: [
            'Mixta: tras ein, kein y posesivos. Donde el artículo no tiene terminación (Nom. masc. ein, Nom./Akk. neutro ein) el adjetivo lleva la marca: -er / -es.',
            'En el resto de la mixta coincide con la débil: -e en Nom./Akk. femenino, -en en todo lo demás.',
            'Fuerte: sin artículo (o tras números, viele, einige, wenige, mehrere). El adjetivo lleva la terminación del artículo determinado (der → -er, das → -es, dem → -em…).',
            'Excepción de la fuerte: genitivo masculino y neutro singular en -en ("trotz starken Regens").',
          ],
          tables: [
            {
              title: 'Declinación mixta',
              head: ['', 'Masculino', 'Femenino', 'Neutro', 'Plural (keine/meine)'],
              rows: [
                ['Nom.', 'ein großer Tisch', 'eine helle Küche', 'ein kleines Bad', 'keine alten Möbel'],
                ['Akk.', 'einen großen Tisch', 'eine helle Küche', 'ein kleines Bad', 'keine alten Möbel'],
                ['Dat.', 'einem großen Tisch', 'einer hellen Küche', 'einem kleinen Bad', 'keinen alten Möbeln'],
                ['Gen.', 'eines großen Tisches', 'einer hellen Küche', 'eines kleinen Bades', 'keiner alten Möbel'],
              ],
            },
            {
              title: 'Declinación fuerte (sin artículo)',
              head: ['', 'Masculino', 'Femenino', 'Neutro', 'Plural'],
              rows: [
                ['Nom.', 'großer Balkon', 'helle Wohnung', 'kleines Zimmer', 'alte Möbel'],
                ['Akk.', 'großen Balkon', 'helle Wohnung', 'kleines Zimmer', 'alte Möbel'],
                ['Dat.', 'großem Balkon', 'heller Wohnung', 'kleinem Zimmer', 'alten Möbeln'],
                ['Gen.', 'großen Balkons', 'heller Wohnung', 'kleinen Zimmers', 'alter Möbel'],
              ],
            },
          ],
          examples: [
            ['Wir haben endlich eine helle Wohnung mit einem großen Balkon gefunden.', 'Por fin hemos encontrado un piso luminoso con un balcón grande.'],
            ['Das ist ein gemütliches Zimmer.', 'Es una habitación acogedora.'],
            ['Möblierte Wohnungen sind in München sehr teuer.', 'Los pisos amueblados son muy caros en Múnich.'],
            ['Zu vermieten: schöne 3-Zimmer-Wohnung mit neuer Küche.', 'Se alquila: bonito piso de 3 habitaciones con cocina nueva.'],
          ],
          traps: [
            '✗ "ein großes Tisch" → ✓ "ein großer Tisch": masculino → -er (como der).',
            '✗ "mit ein neuen Küche" → ✓ "mit einer neuen Küche": el artículo también se declina.',
            'Tras viele/einige/mehrere (plural) → fuerte: "viele alte Möbel", no "viele alten Möbel".',
            'Varios adjetivos seguidos llevan la misma terminación: "ein großer, heller, ruhiger Raum".',
          ],
        },
        vocab: vocab(`
die Einrichtung | die Einrichtungen | la decoración, el mobiliario | Die Einrichtung ist modern und praktisch.
die Möbel | (solo plural) | los muebles | Wir haben gebrauchte Möbel gekauft.
gemütlich | — | acogedor | Das Wohnzimmer ist klein, aber sehr gemütlich.
hell | — | luminoso, claro | Ich suche eine helle Wohnung.
die Miete | die Mieten | el alquiler | Die Miete beträgt 850 Euro warm.
die Nebenkosten | (solo plural) | los gastos de comunidad y suministros | Sind die Nebenkosten in der Miete enthalten?
der Vermieter | die Vermieter | el casero | Der Vermieter hat die Heizung repariert.
umziehen | zog um, ist umgezogen | mudarse | Nächsten Monat ziehen wir nach Hamburg um.
der Umzug | die Umzüge | la mudanza | Kannst du mir beim Umzug helfen?
möbliert | — | amueblado | Das Zimmer ist möbliert.
das Regal | die Regale | la estantería | Die Bücher stehen im Regal.
der Schrank | die Schränke | el armario | Der Schrank passt nicht in das Schlafzimmer.
die Heizung | die Heizungen | la calefacción | Die Heizung funktioniert nicht.
der Quadratmeter | die Quadratmeter | el metro cuadrado | Die Wohnung hat 70 Quadratmeter.
die Wohngemeinschaft (WG) | die Wohngemeinschaften | el piso compartido | Während des Studiums habe ich in einer WG gewohnt.
renovieren | renovierte, hat renoviert | reformar | Die Küche wurde letztes Jahr renoviert.
ruhig | — | tranquilo | Die Straße ist sehr ruhig.
die Lage | die Lagen | la ubicación | Die Wohnung hat eine zentrale Lage.
der Mietvertrag | die Mietverträge | el contrato de alquiler | Ich habe den Mietvertrag gestern unterschrieben.
die Kaution | die Kautionen | la fianza | Die Kaution beträgt drei Monatsmieten.
`),
      },
    ],
  },

  // ------------------------------------------------------------------ UA03
  {
    code: 'UA03',
    title: 'Präpositionen: dativo, acusativo y Wechselpräpositionen',
    level: 'A2',
    goal: 'Saber qué caso pide cada preposición y decidir entre wo? (dativo) y wohin? (acusativo).',
    writing: {
      title: 'Mein Viertel und meine Wohnung',
      prompt: 'Beschreiben Sie Ihr Viertel (wo ist was?) und erklären Sie einem Freund per E-Mail, wie er von der Haltestelle zu Ihrer Wohnung kommt. Beschreiben Sie danach, wo die Möbel in Ihrem Zimmer stehen und wohin Sie nach dem Umzug neue Möbel stellen wollen.',
      words: [120, 160],
      points: ["Wo liegt was im Viertel?", "Weg von der Haltestelle (abbiegen, geradeaus)", "Möbel im Zimmer (stehen, liegen, hängen)", "Pläne für die neue Einrichtung (stellen, legen, hängen)"],
      structures: ['Preposiciones de dativo (aus, bei, mit, nach, seit, von, zu)', 'Preposiciones de acusativo (durch, für, gegen, ohne, um)', 'Wechselpräpositionen: wo? / wohin?', 'stellen/stehen, legen/liegen, hängen'],
    },
    alternatives: [
      {
        title: "Anleitung für den Haussitter",
        prompt: "Eine Freundin passt während Ihres Urlaubs auf Ihre Wohnung und Ihre Katze auf. Schreiben Sie ihr eine Nachricht: Wo findet sie was, und wohin soll sie was räumen?",
        words: [110, 140],
        points: ["Schlüssel und Post", "Katzenfutter und Pflanzen", "Müll und Recycling", "Notfallkontakt und Nachbarn"],
        structures: ["Wechselpräpositionen wo? / wohin?", "liegen/legen, stehen/stellen, hängen", "Preposiciones de dativo (neben, bei, mit)", "Imperativo con du"],
      },
      {
        title: "Mein Lieblingsort in der Stadt",
        prompt: "Beschreiben Sie für ein Reiseforum Ihren Lieblingsort in Ihrer Stadt: wie man dorthin kommt, was es dort gibt und warum man ihn besuchen sollte.",
        words: [120, 150],
        points: ["Weg vom Zentrum", "Was man dort sieht und tun kann", "Beste Uhrzeit und Jahreszeit", "Persönliche Empfehlung"],
        structures: ["Preposiciones fijas de acusativo (durch, um, entlang)", "Preposiciones fijas de dativo (gegenüber, seit, zu)", "Contracciones (zum, zur, am, im, ins)", "Wechselpräpositionen temporales (am Abend, im Sommer)"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'Preposiciones fijas de dativo y de acusativo',
        theme: 'Stadt und Orientierung',
        grammar: {
          title: 'Preposiciones que siempre rigen dativo o acusativo',
          intro: 'Un grupo de preposiciones exige siempre el mismo caso, se hable de lugar, tiempo o modo. Hay que aprenderlas de memoria (con su canción o regla mnemotécnica).',
          rules: [
            'Siempre dativo: aus, außer, bei, gegenüber, mit, nach, seit, von, zu ("aus-bei-mit-nach-seit-von-zu").',
            'Siempre acusativo: bis, durch, für, gegen, ohne, um, entlang (pospuesta) — "DOGFU": durch, ohne, gegen, für, um.',
            'Contracciones obligatorias: zu dem → zum, zu der → zur, bei dem → beim, von dem → vom.',
            'nach + ciudad/país sin artículo; zu + personas, edificios y lugares concretos: "nach Berlin", "zum Arzt", "zur Post".',
            'seit + dativo con presente para acciones que siguen: "Ich wohne seit drei Jahren hier."',
          ],
          tables: [
            {
              title: 'Preposiciones fijas',
              head: ['Dativo', 'Uso típico', 'Acusativo', 'Uso típico'],
              rows: [
                ['aus', 'aus dem Haus, aus Spanien', 'durch', 'durch den Park'],
                ['bei', 'bei meinen Eltern, beim Arzt', 'für', 'für dich, für eine Woche'],
                ['mit', 'mit dem Bus, mit Freunden', 'gegen', 'gegen die Wand, gegen acht Uhr'],
                ['nach', 'nach Hause, nach dem Kurs', 'ohne', 'ohne meinen Schlüssel'],
                ['seit', 'seit einem Monat', 'um', 'um die Ecke, um 9 Uhr'],
                ['von / zu', 'vom Bahnhof zum Rathaus', 'bis', 'bis nächsten Montag'],
              ],
            },
          ],
          examples: [
            ['Gehen Sie durch den Park und dann an der Ampel links.', 'Atraviese el parque y luego a la izquierda en el semáforo.'],
            ['Die Apotheke ist gegenüber dem Rathaus.', 'La farmacia está enfrente del ayuntamiento.'],
            ['Ich fahre mit der U-Bahn zur Uni.', 'Voy en metro a la universidad.'],
            ['Seit dem Umzug wohne ich ganz in der Nähe vom Bahnhof.', 'Desde la mudanza vivo muy cerca de la estación.'],
          ],
          traps: [
            '✗ "Ich gehe zu Hause" → ✓ "Ich gehe nach Hause" (dirección) / "Ich bin zu Hause" (lugar).',
            '✗ "seit drei Jahren habe ich hier gewohnt" (si sigues viviendo) → ✓ "Ich wohne seit drei Jahren hier".',
            '✗ "mit den Bus" → ✓ "mit dem Bus": mit siempre dativo, aunque haya movimiento.',
            'nach dem Essen (temporal, dativo) ≠ nach Hause (dirección): el caso no cambia, el significado sí.',
          ],
        },
        vocab: vocab(`
die Ampel | die Ampeln | el semáforo | An der Ampel biegen Sie rechts ab.
die Kreuzung | die Kreuzungen | el cruce | An der nächsten Kreuzung geradeaus.
abbiegen | bog ab, ist abgebogen | girar (en una calle) | Hier müssen Sie links abbiegen.
geradeaus | — | todo recto | Gehen Sie immer geradeaus.
die Haltestelle | die Haltestellen | la parada | Die Haltestelle ist direkt vor dem Kino.
das Rathaus | die Rathäuser | el ayuntamiento | Das Rathaus liegt am Marktplatz.
die Gegend | die Gegenden | la zona | In dieser Gegend gibt es viele Cafés.
das Viertel | die Viertel | el barrio | Ich wohne in einem ruhigen Viertel.
in der Nähe (+ Gen./von) | — | cerca de | Gibt es hier in der Nähe eine Apotheke?
gegenüber (+ Dat.) | — | enfrente de | Die Bank ist gegenüber dem Bahnhof.
die Fußgängerzone | die Fußgängerzonen | la zona peatonal | In der Fußgängerzone sind viele Geschäfte.
der Bürgersteig | die Bürgersteige | la acera | Bitte fahren Sie nicht auf dem Bürgersteig.
die Brücke | die Brücken | el puente | Gehen Sie über die Brücke.
sich verlaufen | verlief sich, hat sich verlaufen | perderse (a pie) | Ich habe mich in der Altstadt verlaufen.
der Stadtplan | die Stadtpläne | el plano de la ciudad | Ohne Stadtplan finde ich das Museum nicht.
die Richtung | die Richtungen | la dirección | Fahren Sie mit der U3 Richtung Zentrum.
entfernt | — | alejado | Das Hotel ist nur zehn Minuten vom Strand entfernt.
die Altstadt | die Altstädte | el casco antiguo | Die Altstadt ist sehr schön.
die Kirche | die Kirchen | la iglesia | Hinter der Kirche ist ein kleiner Park.
der Platz | die Plätze | la plaza; el sitio | Wir treffen uns auf dem Marktplatz.
`),
      },
      {
        code: 'T02',
        title: 'Wechselpräpositionen y verbos de posición',
        theme: 'In der Wohnung',
        grammar: {
          title: 'an, auf, hinter, in, neben, über, unter, vor, zwischen',
          intro: 'Nueve preposiciones de lugar rigen dativo o acusativo según la pregunta: wo? (situación, sin cambio de lugar) → dativo; wohin? (dirección, movimiento hacia un sitio) → acusativo.',
          rules: [
            'wo? + dativo: "Das Buch liegt auf dem Tisch."',
            'wohin? + acusativo: "Ich lege das Buch auf den Tisch."',
            'Verbos de posición (estado, irregulares, dativo): stehen, liegen, sitzen, hängen (hing), stecken.',
            'Verbos de colocar (acción, regulares, acusativo): stellen, legen, setzen, hängen (hängte), stecken.',
            'Contracciones: in dem → im, in das → ins, an dem → am, an das → ans.',
            'Con sentido temporal, an, in, vor llevan dativo: "am Montag", "im Mai", "vor einer Woche".',
          ],
          tables: [
            {
              title: 'Pares estado / acción',
              head: ['wo? (Dativ) – estado', 'wohin? (Akkusativ) – acción', 'Ejemplo'],
              rows: [
                ['stehen – stand – gestanden', 'stellen – stellte – gestellt', 'Die Vase steht auf dem Tisch / Ich stelle sie auf den Tisch.'],
                ['liegen – lag – gelegen', 'legen – legte – gelegt', 'Das Handy liegt im Bett / Ich lege es ins Bett.'],
                ['sitzen – saß – gesessen', 'setzen – setzte – gesetzt', 'Das Kind sitzt auf dem Stuhl / Ich setze es auf den Stuhl.'],
                ['hängen – hing – gehangen', 'hängen – hängte – gehängt', 'Das Bild hängt an der Wand / Ich hänge es an die Wand.'],
              ],
            },
          ],
          examples: [
            ['Stell die Flaschen bitte in den Kühlschrank!', 'Pon las botellas en la nevera, por favor.'],
            ['Die Schlüssel liegen neben dem Fernseher.', 'Las llaves están al lado de la tele.'],
            ['Wir hängen die Lampe über den Esstisch.', 'Colgamos la lámpara encima de la mesa del comedor.'],
            ['Zwischen dem Sofa und dem Fenster steht eine Pflanze.', 'Entre el sofá y la ventana hay una planta.'],
          ],
          traps: [
            '✗ "Ich lege das Buch auf dem Tisch" → ✓ "auf den Tisch": legen = movimiento → acusativo.',
            '✗ "Der Teller legt auf dem Tisch" → ✓ "liegt": legen necesita objeto; liegen no.',
            'Objetos verticales "stehen" (Flasche, Glas, Schrank); horizontales "liegen" (Buch, Handy, Teppich).',
            'Ir a un sitio no siempre es Wechselpräposition: "zum Bäcker" (zu, dativo fijo) pero "in die Bäckerei".',
          ],
        },
        vocab: vocab(`
der Kühlschrank | die Kühlschränke | la nevera | Die Milch steht im Kühlschrank.
die Schublade | die Schubladen | el cajón | Die Löffel liegen in der Schublade.
der Teppich | die Teppiche | la alfombra | Der Hund liegt auf dem Teppich.
die Wand | die Wände | la pared | Wir hängen das Foto an die Wand.
die Decke | die Decken | el techo; la manta | Die Lampe hängt an der Decke.
der Boden | die Böden | el suelo | Leg die Tasche nicht auf den Boden!
das Kissen | die Kissen | el cojín, la almohada | Auf dem Sofa liegen drei Kissen.
der Spiegel | die Spiegel | el espejo | Der Spiegel hängt über dem Waschbecken.
das Waschbecken | die Waschbecken | el lavabo | Das Waschbecken ist verstopft.
der Herd | die Herde | la cocina (fogones) | Der Topf steht auf dem Herd.
die Spülmaschine | die Spülmaschinen | el lavavajillas | Stell die Teller in die Spülmaschine.
aufräumen | räumte auf, hat aufgeräumt | ordenar | Am Samstag räume ich mein Zimmer auf.
stellen | stellte, hat gestellt | poner (en vertical) | Ich stelle die Blumen auf den Tisch.
legen | legte, hat gelegt | poner (en horizontal) | Leg das Buch bitte ins Regal.
hängen | hängte / hing, hat gehängt / gehangen | colgar / estar colgado | Der Mantel hängt an der Garderobe.
die Garderobe | die Garderoben | el perchero, el guardarropa | Häng deine Jacke an die Garderobe.
das Sofa | die Sofas | el sofá | Die Katze schläft auf dem Sofa.
der Flur | die Flure | el pasillo | Die Schuhe stehen im Flur.
das Fensterbrett | die Fensterbretter | el alféizar | Auf dem Fensterbrett stehen Pflanzen.
die Steckdose | die Steckdosen | el enchufe | Neben dem Bett gibt es keine Steckdose.
`),
      },
    ],
  },

  // ------------------------------------------------------------------ UA04
  {
    code: 'UA04',
    title: 'Vergangenheit: Perfekt y Präteritum',
    level: 'A2',
    goal: 'Contar en pasado con naturalidad: Perfekt al hablar, Präteritum al escribir y con los verbos frecuentes.',
    writing: {
      title: 'Ein unvergessliches Erlebnis',
      prompt: 'Erzählen Sie in einem Blogeintrag von einem Erlebnis, das Sie nie vergessen werden (eine Reise, ein Konzert, ein Missgeschick…). Schreiben Sie die Einleitung im Perfekt, die Erzählung im Präteritum und erklären Sie mit dem Plusquamperfekt, was vorher passiert war.',
      words: [140, 180],
      points: ["Wann und wo es passiert ist", "Was genau passiert ist (Höhepunkt)", "Was vorher passiert war", "Warum Sie es nie vergessen"],
      structures: ['Perfekt con haben/sein', 'Präteritum de verbos fuertes y modales', 'Plusquamperfekt', 'Conectores temporales: zuerst, dann, danach, schließlich'],
    },
    alternatives: [
      {
        title: "Mein Lebenslauf in Worten",
        prompt: "Für eine Bewerbung in Deutschland sollen Sie Ihren Werdegang als Fließtext beschreiben: Kindheit, Ausbildung, Studium, Berufserfahrung und wichtige Entscheidungen.",
        words: [140, 180],
        points: ["Herkunft und Schulzeit", "Studium und Abschlüsse", "Praktika und Stellen", "Wichtige Wendepunkte"],
        structures: ["Präteritum de verbos regulares e irregulares", "Modales en Präteritum (konnte, musste, wollte)", "Plusquamperfekt con nachdem", "als para hechos únicos"],
      },
      {
        title: "Ein verrücktes Wochenende",
        prompt: "Schreiben Sie einer Freundin eine lange Nachricht über Ihr letztes Wochenende, an dem viel Unerwartetes passiert ist.",
        words: [120, 160],
        points: ["Ursprünglicher Plan", "Was dann passiert ist", "Wen Sie getroffen haben", "Wie es ausgegangen ist"],
        structures: ["Perfekt con haben y sein", "Partizip II de separables e inseparables", "Verbos en -ieren", "Conectores zuerst, dann, danach, am Ende"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'Perfekt: haben o sein y el Partizip II',
        theme: 'Freizeit und Erlebnisse',
        grammar: {
          title: 'El Perfekt',
          intro: 'Es el pasado de la lengua hablada y de los mensajes informales. Se forma con haben o sein en presente + Partizip II al final de la oración.',
          rules: [
            'sein con verbos de movimiento sin objeto directo (fahren, gehen, fliegen, laufen), cambio de estado (aufwachen, einschlafen, sterben, werden) y con sein, bleiben, passieren.',
            'haben con todos los demás, incluidos los reflexivos y los que llevan acusativo ("Ich habe das Auto nach Hause gefahren").',
            'Partizip II regular: ge- + raíz + -t (machen → gemacht). Irregular: ge- + raíz (a veces cambiada) + -en (sehen → gesehen, finden → gefunden).',
            'Separables: el ge- va entre prefijo y raíz (einkaufen → eingekauft). Inseparables (be-, ge-, er-, ver-, zer-, ent-, emp-, miss-) y verbos en -ieren: sin ge- (besuchen → besucht, studieren → studiert).',
          ],
          tables: [
            {
              title: 'Tipos de Partizip II',
              head: ['Tipo', 'Infinitivo', 'Partizip II', 'Auxiliar'],
              rows: [
                ['regular', 'spielen', 'gespielt', 'haben'],
                ['irregular', 'schreiben', 'geschrieben', 'haben'],
                ['separable', 'ankommen', 'angekommen', 'sein'],
                ['inseparable', 'verstehen', 'verstanden', 'haben'],
                ['-ieren', 'telefonieren', 'telefoniert', 'haben'],
                ['mixto', 'bringen / denken / wissen', 'gebracht / gedacht / gewusst', 'haben'],
              ],
            },
          ],
          examples: [
            ['Am Wochenende sind wir ans Meer gefahren und sind viel geschwommen.', 'El fin de semana fuimos al mar y nadamos mucho.'],
            ['Was ist passiert? – Ich habe meinen Schlüssel verloren.', '¿Qué ha pasado? – He perdido la llave.'],
            ['Bist du gut angekommen?', '¿Has llegado bien?'],
            ['Wir haben uns im Urlaub super erholt.', 'Hemos descansado de maravilla en las vacaciones.'],
          ],
          traps: [
            '✗ "Ich habe nach Berlin gefahren" → ✓ "Ich bin nach Berlin gefahren" (movimiento sin objeto).',
            '✗ "Ich bin geblieben zu Hause" → ✓ "Ich bin zu Hause geblieben": el participio va al final.',
            '✗ "gebesucht", "gestudiert" → ✓ "besucht", "studiert".',
            'schwimmen, laufen, tanzen: con desplazamiento siempre sein ("Ich bin über den See geschwommen"). Como simple actividad el norte usa a veces haben, pero sein es siempre correcto: úsalo en el examen.',
          ],
        },
        vocab: vocab(`
das Erlebnis | die Erlebnisse | la experiencia, la vivencia | Die Reise war ein tolles Erlebnis.
unternehmen | unternahm, hat unternommen | hacer (planes, actividades) | Was wollen wir am Wochenende unternehmen?
der Ausflug | die Ausflüge | la excursión | Wir haben einen Ausflug an den See gemacht.
wandern | wanderte, ist gewandert | hacer senderismo | Im Sommer sind wir in den Alpen gewandert.
sich erholen | erholte sich, hat sich erholt | descansar, recuperarse | Im Urlaub habe ich mich gut erholt.
die Ausstellung | die Ausstellungen | la exposición | Hast du die neue Ausstellung im Museum gesehen?
die Eintrittskarte | die Eintrittskarten | la entrada | Die Eintrittskarten für das Konzert waren ausverkauft.
ausverkauft | — | agotado | Das Spiel ist schon ausverkauft.
der Verein | die Vereine | el club, la asociación | Ich bin Mitglied in einem Laufverein.
das Hobby | die Hobbys | la afición | Fotografieren ist mein liebstes Hobby.
verbringen | verbrachte, hat verbracht | pasar (el tiempo) | Wir haben das Wochenende auf dem Land verbracht.
passieren | passierte, ist passiert | pasar, ocurrir | Was ist gestern passiert?
die Veranstaltung | die Veranstaltungen | el evento | Die Veranstaltung beginnt um 19 Uhr.
sich verabreden | verabredete sich, hat sich verabredet | quedar con alguien | Ich habe mich mit Anna zum Kaffee verabredet.
spannend | — | emocionante, apasionante | Der Film war unglaublich spannend.
langweilig | — | aburrido | Die Party war leider ziemlich langweilig.
das Abenteuer | die Abenteuer | la aventura | Die Radtour war ein echtes Abenteuer.
die Freizeit | — (sin plural) | el tiempo libre | In meiner Freizeit lese ich gern.
teilnehmen an (+ Dat.) | nahm teil, hat teilgenommen | participar en | Ich habe an einem Halbmarathon teilgenommen.
genießen | genoss, hat genossen | disfrutar | Wir haben die Ruhe in den Bergen genossen.
`),
      },
      {
        code: 'T02',
        title: 'Präteritum y Plusquamperfekt',
        theme: 'Lebenslauf und Erinnerungen',
        grammar: {
          title: 'El Präteritum (pasado narrativo) y el Plusquamperfekt',
          intro: 'El Präteritum es el pasado de los textos escritos (narraciones, noticias, biografías). En la lengua hablada se usa casi solo con sein, haben, los modales y unos pocos verbos (es gab, ich dachte, ich wusste). El Plusquamperfekt expresa lo anterior a otro pasado.',
          rules: [
            'Débiles: raíz + -te + terminación (ich machte, du machtest, er machte, wir machten, ihr machtet, sie machten).',
            'Fuertes: cambian la vocal y no llevan -te (ich ging, ich kam, ich sah); 1.ª y 3.ª persona del singular sin terminación.',
            'Modales: sin Umlaut + -te (können → konnte, müssen → musste, dürfen → durfte, wollen → wollte, sollen → sollte, mögen → mochte).',
            'Mixtos: cambian la vocal y llevan -te (bringen → brachte, denken → dachte, wissen → wusste, kennen → kannte).',
            'Plusquamperfekt: hatte/war (Präteritum) + Partizip II. "Als ich ankam, war der Zug schon abgefahren."',
          ],
          tables: [
            {
              title: 'Präteritum: verbos imprescindibles',
              head: ['Infinitivo', 'ich/er/sie', 'wir/sie/Sie', 'Perfekt'],
              rows: [
                ['sein', 'war', 'waren', 'ist gewesen'],
                ['haben', 'hatte', 'hatten', 'hat gehabt'],
                ['werden', 'wurde', 'wurden', 'ist geworden'],
                ['gehen / kommen', 'ging / kam', 'gingen / kamen', 'ist gegangen / gekommen'],
                ['geben (es gibt)', 'gab', 'gaben', 'hat gegeben'],
                ['finden / bleiben', 'fand / blieb', 'fanden / blieben', 'hat gefunden / ist geblieben'],
              ],
            },
          ],
          examples: [
            ['Nach dem Abitur zog ich nach Madrid und begann ein Informatikstudium.', 'Después del bachillerato me mudé a Madrid y empecé Informática.'],
            ['Als Kind wollte ich Pilot werden.', 'De niño quería ser piloto.'],
            ['Es gab damals noch keine Smartphones.', 'Entonces aún no había smartphones.'],
            ['Nachdem ich das Praktikum beendet hatte, bekam ich eine feste Stelle.', 'Después de terminar las prácticas conseguí un puesto fijo.'],
          ],
          traps: [
            '✗ "ich konnte" con Umlaut ("ich könnte" es Konjunktiv II = podría). Präteritum: konnte, musste, durfte.',
            '✗ "ich gingte" → ✓ "ich ging": los fuertes no llevan -te.',
            'nachdem + Plusquamperfekt en la subordinada y Präteritum/Perfekt en la principal: "Nachdem ich gegessen hatte, ging ich spazieren".',
            'Al hablar: "Ich war in Berlin" (Präteritum de sein) suena natural; "Ich bin in Berlin gewesen" es correcto pero más pesado.',
          ],
        },
        vocab: vocab(`
der Lebenslauf | die Lebensläufe | el currículum | Bitte schicken Sie uns Ihren Lebenslauf.
die Kindheit | — (sin plural) | la infancia | In meiner Kindheit wohnten wir auf dem Land.
aufwachsen | wuchs auf, ist aufgewachsen | criarse, crecer | Ich bin in Valencia aufgewachsen.
die Ausbildung | die Ausbildungen | la formación profesional | Nach der Schule machte sie eine Ausbildung zur Krankenpflegerin.
der Abschluss | die Abschlüsse | la titulación, el título | Ich habe einen Abschluss in Informatik.
das Abitur | — (sin plural) | el bachillerato (examen final) | Er machte 2015 sein Abitur.
das Praktikum | die Praktika | las prácticas | Ich habe ein Praktikum bei einer Bank gemacht.
sich erinnern an (+ Akk.) | erinnerte sich, hat sich erinnert | acordarse de | Ich erinnere mich gern an meine Schulzeit.
die Erinnerung | die Erinnerungen | el recuerdo | Ich habe schöne Erinnerungen an diesen Sommer.
damals | — | entonces, en aquella época | Damals gab es noch kein Internet.
beenden | beendete, hat beendet | terminar | Sie beendete ihr Studium mit 23.
die Stelle | die Stellen | el puesto de trabajo | Er bekam eine Stelle in Berlin.
sich bewerben um (+ Akk.) | bewarb sich, hat sich beworben | solicitar (un puesto) | Ich habe mich um ein Stipendium beworben.
die Erfahrung | die Erfahrungen | la experiencia | Im Ausland habe ich viele Erfahrungen gesammelt.
heiraten | heiratete, hat geheiratet | casarse | Meine Großeltern heirateten 1965.
der Umzug | die Umzüge | la mudanza | Nach dem Umzug fand ich schnell neue Freunde.
der Wendepunkt | die Wendepunkte | el punto de inflexión | Das Auslandsjahr war ein Wendepunkt in meinem Leben.
gründen | gründete, hat gegründet | fundar | Mein Onkel gründete eine kleine Firma.
früher | — | antes, antiguamente | Früher habe ich viel mehr gelesen.
das Jahrzehnt | die Jahrzehnte | la década | In diesem Jahrzehnt hat sich viel verändert.
`),
      },
    ],
  },

  // ------------------------------------------------------------------ UA05
  {
    code: 'UA05',
    title: 'Nebensätze: oraciones subordinadas',
    level: 'B1',
    goal: 'Enlazar ideas con subordinadas y mandar el verbo al final sin pensarlo.',
    writing: {
      title: 'Warum ich Deutsch lerne',
      prompt: 'Schreiben Sie einen Forumsbeitrag: Warum lernen Sie Deutsch, was fällt Ihnen leicht oder schwer, und was wollen Sie in Zukunft damit erreichen? Verwenden Sie mindestens sieben verschiedene Konnektoren aus der Liste.',
      words: [150, 180],
      points: ["Persönliche Gründe", "Beruflicher Nutzen", "Schwierigkeiten und Lösungen", "Ziele für die nächsten Jahre"],
      structures: ['weil / da / denn / deshalb', 'dass, ob y preguntas indirectas', 'obwohl / trotzdem', 'wenn / als, damit / um … zu'],
    },
    alternatives: [
      {
        title: "Bewerbung um einen Platz im Sprachkurs",
        prompt: "Sie bewerben sich um ein Stipendium für einen Intensivkurs in Freiburg. Schreiben Sie ein Motivationsschreiben.",
        words: [150, 180],
        points: ["Wer Sie sind und was Sie machen", "Warum gerade dieser Kurs", "Was Sie bisher gelernt haben", "Was Sie danach erreichen wollen"],
        structures: ["weil / da / denn", "dass y ob", "um … zu / damit", "obwohl / trotzdem"],
      },
      {
        title: "Mein erster Arbeitstag",
        prompt: "Erzählen Sie in einem Forum für Expats von Ihrem ersten Arbeitstag in einer neuen Firma: was gut lief, was schwierig war und was Sie Neuen raten.",
        words: [140, 170],
        points: ["Ankunft und Kollegen", "Aufgaben und Besprechungen", "Kulturelle Unterschiede", "Ratschläge für Neue"],
        structures: ["als / wenn en pasado", "bevor / nachdem / während", "Preguntas indirectas (wie, wo, ob)", "Subordinada en posición I + inversión"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'weil, dass, obwohl, ob y el verbo al final',
        theme: 'Arbeit und Beruf',
        grammar: {
          title: 'Subordinadas causales, completivas y concesivas',
          intro: 'En la subordinada el verbo conjugado va al FINAL. Si la subordinada va primero, ocupa la posición I y la principal empieza por el verbo ("verbo-coma-verbo").',
          rules: [
            'weil / da (causa): "Ich bleibe zu Hause, weil ich krank bin." (da suele ir delante: "Da ich krank bin, …").',
            'dass (completiva): tras verbos de opinión y decir: "Ich glaube, dass er recht hat."',
            'ob (sí/no indirecto) y palabras W (indirectas): "Weißt du, ob/wann der Kurs beginnt?"',
            'obwohl (concesiva, "aunque"): "Obwohl ich müde bin, gehe ich zum Training."',
            'Con separables el verbo se une al final: "…, weil der Zug um 8 abfährt." Con modales y Perfekt, el conjugado va el último: "…, weil ich arbeiten muss / weil ich gearbeitet habe."',
          ],
          tables: [
            {
              title: 'Misma idea, tres conectores',
              head: ['Conector', 'Tipo', 'Ejemplo'],
              rows: [
                ['weil', 'subordinante (verbo al final)', 'Ich lerne Deutsch, weil ich in Berlin arbeiten will.'],
                ['denn', 'coordinante (posición 0)', 'Ich lerne Deutsch, denn ich will in Berlin arbeiten.'],
                ['deshalb', 'adverbio (posición I, inversión)', 'Ich will in Berlin arbeiten, deshalb lerne ich Deutsch.'],
                ['obwohl', 'subordinante', 'Obwohl die Arbeit stressig ist, gefällt sie mir.'],
                ['trotzdem', 'adverbio (inversión)', 'Die Arbeit ist stressig, trotzdem gefällt sie mir.'],
              ],
            },
          ],
          examples: [
            ['Mein Chef hat gesagt, dass ich nächste Woche Homeoffice machen kann.', 'Mi jefe ha dicho que la semana que viene puedo teletrabajar.'],
            ['Können Sie mir sagen, wann das Vorstellungsgespräch stattfindet?', '¿Me puede decir cuándo es la entrevista?'],
            ['Weil ich Überstunden gemacht habe, bekomme ich einen Tag frei.', 'Como he hecho horas extra, me dan un día libre.'],
            ['Ich weiß noch nicht, ob ich die Stelle annehme.', 'Todavía no sé si aceptaré el puesto.'],
          ],
          traps: [
            '✗ "…, weil ich bin müde" → ✓ "…, weil ich müde bin" (en la lengua hablada se oye, en el examen es error).',
            '✗ "Weil ich müde bin, ich gehe…" → ✓ "Weil ich müde bin, gehe ich…".',
            '✗ "…, dass ich kann morgen kommen" → ✓ "…, dass ich morgen kommen kann".',
            'ob ≠ wenn: "Ich weiß nicht, ob er kommt" (si = whether). wenn es condicional/temporal.',
          ],
        },
        vocab: vocab(`
der Arbeitgeber | die Arbeitgeber | el empleador | Mein Arbeitgeber bezahlt mir den Deutschkurs.
der Arbeitnehmer | die Arbeitnehmer | el empleado, el trabajador | Die Arbeitnehmer fordern mehr Gehalt.
das Gehalt | die Gehälter | el sueldo | Das Gehalt wird am Monatsende überwiesen.
die Überstunde | die Überstunden | la hora extra | Diese Woche habe ich viele Überstunden gemacht.
das Vorstellungsgespräch | die Vorstellungsgespräche | la entrevista de trabajo | Morgen habe ich ein Vorstellungsgespräch.
die Bewerbung | die Bewerbungen | la solicitud (de empleo) | Ich habe meine Bewerbung per E-Mail geschickt.
der Kollege / die Kollegin | die Kollegen / die Kolleginnen | el compañero / la compañera | Meine Kollegen sind sehr hilfsbereit.
die Abteilung | die Abteilungen | el departamento | Ich arbeite in der IT-Abteilung.
die Besprechung | die Besprechungen | la reunión | Die Besprechung dauert bis elf Uhr.
die Frist | die Fristen | el plazo | Die Frist für das Projekt endet am Freitag.
kündigen | kündigte, hat gekündigt | dimitir; despedir | Sie hat ihre Stelle gekündigt.
befristet | — | temporal (contrato) | Ich habe einen befristeten Vertrag.
die Teilzeit | — (sin plural) | la media jornada | Seit der Geburt arbeitet er in Teilzeit.
die Vollzeit | — (sin plural) | la jornada completa | Die Stelle ist in Vollzeit.
selbstständig | — | autónomo | Mein Bruder ist selbstständig.
die Aufgabe | die Aufgaben | la tarea, la función | Zu meinen Aufgaben gehört die Kundenbetreuung.
verantwortlich für (+ Akk.) | — | responsable de | Ich bin für die Datenbank verantwortlich.
der Feierabend | die Feierabende | la hora de salir | Um fünf habe ich Feierabend.
die Gleitzeit | — (sin plural) | el horario flexible | Dank Gleitzeit kann ich später anfangen.
das Homeoffice | — (sin plural) | el teletrabajo | Zweimal pro Woche mache ich Homeoffice.
`),
      },
      {
        code: 'T02',
        title: 'wenn / als, damit / um … zu',
        theme: 'Studium und Lernen',
        grammar: {
          title: 'Temporales (wenn, als, während, bevor, nachdem) y finales (damit, um … zu)',
          intro: 'wenn y als se traducen ambos por "cuando", pero no son intercambiables en pasado. Para expresar finalidad, um … zu con infinitivo y damit con verbo conjugado.',
          rules: [
            'als: una sola vez en el pasado ("Als ich 18 war, …").',
            'wenn: presente/futuro y acciones repetidas en el pasado ("Immer wenn ich in Berlin war, …"). También condicional (si).',
            'während (mientras), bevor (antes de que), nachdem (después de que), bis (hasta que), seit/seitdem (desde que), sobald (en cuanto).',
            'um … zu + infinitivo: mismo sujeto en ambas oraciones ("Ich lerne viel, um die Prüfung zu bestehen").',
            'damit + verbo conjugado: sujetos distintos (también posible con el mismo): "Ich erkläre es langsam, damit alle es verstehen."',
            'Separables con zu: "um früh aufzustehen".',
          ],
          tables: [
            {
              title: 'als frente a wenn',
              head: ['', 'Una vez', 'Varias veces / siempre'],
              rows: [
                ['Pasado', 'als: Als ich das Zeugnis bekam, war ich glücklich.', 'wenn: Wenn ich eine gute Note hatte, gab es Eis.'],
                ['Presente / futuro', 'wenn: Wenn ich fertig bin, rufe ich dich an.', 'wenn: Wenn ich lerne, höre ich Musik.'],
              ],
            },
            {
              title: 'Finalidad',
              head: ['Conector', 'Condición', 'Ejemplo'],
              rows: [
                ['um … zu', 'mismo sujeto', 'Ich gehe in die Bibliothek, um in Ruhe zu lernen.'],
                ['damit', 'sujetos distintos (o iguales)', 'Ich lerne mit Karteikarten, damit ich die Wörter nicht vergesse.'],
              ],
            },
          ],
          examples: [
            ['Als ich mit dem Studium anfing, verstand ich fast nichts.', 'Cuando empecé la carrera, no entendía casi nada.'],
            ['Wenn ich eine Prüfung habe, schlafe ich schlecht.', 'Cuando tengo un examen, duermo mal.'],
            ['Bevor du die Hausarbeit abgibst, solltest du sie korrigieren lassen.', 'Antes de entregar el trabajo, deberías pedir que te lo corrijan.'],
            ['Ich wiederhole den Stoff jede Woche, um ihn nicht zu vergessen.', 'Repaso la materia cada semana para no olvidarla.'],
          ],
          traps: [
            '✗ "Wenn ich klein war, …" (una época concreta) → ✓ "Als ich klein war, …".',
            '✗ "Ich lerne, um ich die Prüfung bestehe" → ✓ "um die Prüfung zu bestehen" o "damit ich die Prüfung bestehe".',
            '✗ "um zu aufstehen" → ✓ "um aufzustehen".',
            'während también es preposición con genitivo ("während des Studiums") — no confundir con la conjunción.',
          ],
        },
        vocab: vocab(`
das Studium | die Studien | los estudios (universitarios) | Mein Studium dauert noch zwei Semester.
die Vorlesung | die Vorlesungen | la clase magistral | Die Vorlesung fängt um acht Uhr an.
das Seminar | die Seminare | el seminario | Im Seminar müssen wir ein Referat halten.
die Prüfung | die Prüfungen | el examen | Die Prüfung war schwieriger als gedacht.
bestehen | bestand, hat bestanden | aprobar | Ich habe alle Prüfungen bestanden.
durchfallen | fiel durch, ist durchgefallen | suspender | Er ist in Statistik durchgefallen.
die Note | die Noten | la nota | Ich habe eine gute Note bekommen.
wiederholen | wiederholte, hat wiederholt | repasar, repetir | Vor der Prüfung wiederhole ich alle Themen.
der Stoff | die Stoffe | la materia, el temario | Der Stoff ist sehr umfangreich.
die Hausarbeit | die Hausarbeiten | el trabajo escrito | Die Hausarbeit muss bis Freitag abgegeben werden.
abgeben | gab ab, hat abgegeben | entregar | Wann müssen wir die Aufgaben abgeben?
das Referat | die Referate | la exposición oral | Morgen halte ich ein Referat über KI.
sich konzentrieren auf (+ Akk.) | konzentrierte sich, hat sich konzentriert | concentrarse en | In der Bibliothek kann ich mich besser konzentrieren.
die Karteikarte | die Karteikarten | la ficha (de estudio) | Ich lerne Vokabeln mit Karteikarten.
das Stipendium | die Stipendien | la beca | Sie hat ein Stipendium für ein Auslandsjahr bekommen.
die Abschlussarbeit | die Abschlussarbeiten | el trabajo de fin de estudios | Ich schreibe gerade meine Abschlussarbeit.
der Betreuer | die Betreuer | el tutor | Mein Betreuer gibt mir hilfreiche Tipps.
auswendig lernen | lernte auswendig, hat auswendig gelernt | aprender de memoria | Ich muss die Formeln auswendig lernen.
die Lerngruppe | die Lerngruppen | el grupo de estudio | In der Lerngruppe erklären wir uns den Stoff.
sich anmelden für (+ Akk.) | meldete sich an, hat sich angemeldet | inscribirse en | Ich habe mich für den Prüfungstermin im Februar angemeldet.
`),
      },
    ],
  },

  // ------------------------------------------------------------------ UA06
  {
    code: 'UA06',
    title: 'Relativsätze: oraciones de relativo',
    level: 'B1',
    goal: 'Describir personas y cosas con relativas en los cuatro casos y con preposición.',
    writing: {
      title: 'Ein Mensch, der mich geprägt hat',
      prompt: 'Beschreiben Sie eine Person, die Ihr Leben beeinflusst hat, und ein Gerät oder eine App, ohne die Sie nicht leben könnten. Verwenden Sie mindestens acht Relativsätze, davon zwei mit Präposition und einen mit dessen oder deren.',
      words: [140, 180],
      points: ["Wer die Person ist und woher Sie sie kennen", "Eigenschaften mit Beispielen", "Was Sie von ihr gelernt haben", "Das Gerät / die App und ihre Funktionen"],
      structures: ['Relativos en nominativo, acusativo y dativo', 'dessen / deren (genitivo)', 'Preposición + relativo (mit dem, für die, an das)', 'wo / was como relativos'],
    },
    alternatives: [
      {
        title: "Die perfekte Mitbewohnerin",
        prompt: "Sie suchen eine neue Person für Ihre WG. Beschreiben Sie in einer Anzeige die Wohnung, die Leute, die dort wohnen, und die Person, die Sie suchen.",
        words: [130, 160],
        points: ["Die Wohnung und das Viertel", "Die aktuellen Mitbewohner", "Was die neue Person mitbringen soll", "Was ihr nicht gefallen wird"],
        structures: ["Relativos en Nom./Akk./Dat.", "denen en plural", "Preposición + relativo", "wo / was"],
      },
      {
        title: "Technik, die mein Leben verändert hat",
        prompt: "Schreiben Sie einen Beitrag für ein Technik-Magazin über ein Gerät oder eine Software, mit der Sie täglich arbeiten (z. B. im Máster), und über die Firma, die sie entwickelt hat.",
        words: [140, 180],
        points: ["Was es ist und wofür man es benutzt", "Vorteile im Alltag", "Probleme und Datenschutz", "Empfehlung"],
        structures: ["dessen / deren", "mit dem / für die / über den", "alles, was … / das Beste, was …", "Relativa referida a toda la frase con was"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'Pronombre relativo en nominativo, acusativo y dativo',
        theme: 'Menschen und Beziehungen',
        grammar: {
          title: 'der, die, das… como pronombres relativos',
          intro: 'La relativa explica un sustantivo. El pronombre toma el GÉNERO y NÚMERO del sustantivo al que se refiere, pero el CASO de la función que cumple dentro de la relativa. El verbo va al final.',
          rules: [
            'Paso 1: ¿a qué sustantivo se refiere? → género y número.',
            'Paso 2: ¿qué función tiene dentro de la relativa? (sujeto → Nom., objeto directo → Akk., objeto indirecto o verbo con dativo → Dat.).',
            'Las formas son las del artículo determinado salvo en el dativo plural: denen.',
            'La relativa va entre comas y, normalmente, justo detrás del sustantivo. Si solo queda el segundo verbo, puede salir detrás: "Ich habe den Mann gesehen, der …".',
          ],
          tables: [
            {
              title: 'Pronombres relativos',
              head: ['', 'Masculino', 'Femenino', 'Neutro', 'Plural'],
              rows: [
                ['Nom.', 'der', 'die', 'das', 'die'],
                ['Akk.', 'den', 'die', 'das', 'die'],
                ['Dat.', 'dem', 'der', 'dem', 'denen'],
                ['Gen.', 'dessen', 'deren', 'dessen', 'deren'],
              ],
            },
          ],
          examples: [
            ['Das ist die Freundin, die ich im Erasmus kennengelernt habe.', 'Esta es la amiga a la que conocí en el Erasmus.'],
            ['Der Kollege, dem ich bei dem Umzug geholfen habe, hat mich zum Essen eingeladen.', 'El compañero al que ayudé con la mudanza me ha invitado a comer.'],
            ['Meine Nachbarn, denen ich die Schlüssel gegeben habe, gießen die Blumen.', 'Mis vecinos, a los que les di las llaves, riegan las plantas.'],
            ['Kennst du den Mann, der dort am Fenster steht?', '¿Conoces al hombre que está allí junto a la ventana?'],
          ],
          traps: [
            '✗ "die Freundin, der ich kennengelernt habe" → ✓ "die ich kennengelernt habe": kennenlernen pide acusativo.',
            '✗ "die Leute, die ich geholfen habe" → ✓ "denen ich geholfen habe": helfen + dativo, plural = denen.',
            '✗ "der Mann, der steht dort" → ✓ "der dort steht": verbo al final.',
            'El caso lo decide el verbo de la relativa, no el de la principal.',
          ],
        },
        vocab: vocab(`
die Beziehung | die Beziehungen | la relación | Wir haben eine gute Beziehung zueinander.
sich verlieben in (+ Akk.) | verliebte sich, hat sich verliebt | enamorarse de | Er hat sich in seine Kollegin verliebt.
sich trennen von (+ Dat.) | trennte sich, hat sich getrennt | separarse de | Sie haben sich nach fünf Jahren getrennt.
der Bekannte | die Bekannten | el conocido | Ein Bekannter hat mir die Wohnung vermittelt.
der Nachbar / die Nachbarin | die Nachbarn / die Nachbarinnen | el vecino / la vecina | Unsere Nachbarn sind sehr freundlich.
vertrauen (+ Dat.) | vertraute, hat vertraut | confiar en | Ich vertraue meiner besten Freundin.
das Vertrauen | — (sin plural) | la confianza | Vertrauen ist in einer Freundschaft wichtig.
sich streiten | stritt sich, hat sich gestritten | discutir, pelearse | Meine Geschwister streiten sich oft.
sich versöhnen | versöhnte sich, hat sich versöhnt | reconciliarse | Nach dem Streit haben wir uns schnell versöhnt.
der Streit | die Streite | la pelea, la discusión | Es gab einen Streit wegen des Geldes.
die Freundschaft | die Freundschaften | la amistad | Unsere Freundschaft hält schon zwanzig Jahre.
zuverlässig | — | fiable, de confianza | Mein Mitbewohner ist sehr zuverlässig.
ehrlich | — | sincero | Sei bitte ehrlich zu mir.
eifersüchtig | — | celoso | Er ist eifersüchtig auf ihren Ex-Freund.
die Hochzeit | die Hochzeiten | la boda | Die Hochzeit findet im Juni statt.
der Ehemann / die Ehefrau | die Ehemänner / die Ehefrauen | el marido / la esposa | Ihr Ehemann kommt aus Österreich.
die Verwandten | (plural) | los parientes | Zu Weihnachten besuchen wir alle Verwandten.
sich kümmern um (+ Akk.) | kümmerte sich, hat sich gekümmert | ocuparse de, cuidar | Meine Schwester kümmert sich um unsere Oma.
kennenlernen | lernte kennen, hat kennengelernt | conocer (a alguien) | Wo habt ihr euch kennengelernt?
das Verständnis | — (sin plural) | la comprensión | Danke für dein Verständnis.
`),
      },
      {
        code: 'T02',
        title: 'Relativos con preposición, en genitivo, y wo/was',
        theme: 'Medien und Technik',
        grammar: {
          title: 'Preposición + relativo, dessen/deren y relativos wo, was, wer',
          intro: 'Si el verbo o la expresión de la relativa lleva preposición, esta va delante del pronombre. El genitivo expresa posesión. Para lugares, cosas indefinidas y frases enteras se usan wo, was y wer.',
          rules: [
            'Preposición + relativo en el caso que pida la preposición: "das Handy, mit dem ich fotografiere"; "die App, für die ich bezahle".',
            'Genitivo: dessen (masc./neutro), deren (fem./plural). El sustantivo que sigue va SIN artículo: "der Kollege, dessen Laptop kaputt ist".',
            'wo para lugares ("die Stadt, wo ich wohne" = "in der ich wohne").',
            'was tras das, alles, nichts, etwas, vieles, superlativos neutros y para referirse a toda la frase anterior: "Er hat angerufen, was mich gefreut hat."',
            'wer … (der) para personas indefinidas: "Wer viel liest, (der) lernt viel."',
          ],
          tables: [
            {
              title: 'Relativos especiales',
              head: ['Antecedente', 'Relativo', 'Ejemplo'],
              rows: [
                ['verbo con preposición', 'Präp. + der/die/das', 'Das ist das Programm, mit dem ich arbeite.'],
                ['posesión', 'dessen / deren', 'Die Firma, deren Software ich nutze, ist aus Berlin.'],
                ['lugar', 'wo (= in dem…)', 'Das ist das Café, wo es WLAN gibt.'],
                ['alles / nichts / etwas / das', 'was', 'Alles, was du brauchst, ist ein Laptop.'],
                ['frase completa', 'was', 'Mein Akku ist leer, was sehr ärgerlich ist.'],
              ],
            },
          ],
          examples: [
            ['Das ist die App, mit der ich meine Ausgaben kontrolliere.', 'Esta es la app con la que controlo mis gastos.'],
            ['Der Podcast, über den alle sprechen, ist wirklich gut.', 'El pódcast del que todo el mundo habla es muy bueno.'],
            ['Meine Freundin, deren Blog sehr erfolgreich ist, arbeitet als Journalistin.', 'Mi amiga, cuyo blog tiene mucho éxito, trabaja de periodista.'],
            ['Das Beste, was du machen kannst, ist ein Backup.', 'Lo mejor que puedes hacer es una copia de seguridad.'],
          ],
          traps: [
            '✗ "die App, der ich mit arbeite" → ✓ "die App, mit der ich arbeite": la preposición va delante.',
            '✗ "der Mann, dessen der Hund…" → ✓ "dessen Hund": sin artículo tras dessen/deren.',
            '✗ "alles, das ich weiß" → ✓ "alles, was ich weiß".',
            'deren concuerda con el poseedor, no con lo poseído: "die Frau, deren Mann…" / "der Mann, dessen Frau…".',
          ],
        },
        vocab: vocab(`
das Gerät | die Geräte | el aparato | Welche Geräte nutzt du jeden Tag?
herunterladen | lud herunter, hat heruntergeladen | descargar | Ich habe die App gestern heruntergeladen.
hochladen | lud hoch, hat hochgeladen | subir (un archivo) | Er lädt jeden Tag Fotos hoch.
der Bildschirm | die Bildschirme | la pantalla | Der Bildschirm ist kaputt.
der Akku | die Akkus | la batería | Mein Akku ist fast leer.
aufladen | lud auf, hat aufgeladen | cargar (la batería) | Ich muss mein Handy aufladen.
die Nachricht | die Nachrichten | el mensaje; la noticia | Hast du meine Nachricht bekommen?
die Zeitschrift | die Zeitschriften | la revista | Ich habe die Zeitschrift abonniert.
die Werbung | — (sin plural) | la publicidad | Im Fernsehen gibt es zu viel Werbung.
das Passwort | die Passwörter | la contraseña | Ich habe mein Passwort vergessen.
speichern | speicherte, hat gespeichert | guardar (datos) | Speicher die Datei bitte in der Cloud.
die Datei | die Dateien | el archivo | Die Datei ist zu groß für eine E-Mail.
der Datenschutz | — (sin plural) | la protección de datos | Der Datenschutz ist in Deutschland sehr streng.
sich informieren über (+ Akk.) | informierte sich, hat sich informiert | informarse sobre | Ich informiere mich online über die Nachrichten.
die Sendung | die Sendungen | el programa (TV/radio) | Die Sendung läuft jeden Sonntag.
der Bericht | die Berichte | el reportaje, el informe | Ich habe einen interessanten Bericht gelesen.
abhängig von (+ Dat.) | — | dependiente de | Viele Jugendliche sind von ihrem Handy abhängig.
die Verbindung | die Verbindungen | la conexión | Die Internetverbindung ist hier sehr langsam.
einschalten | schaltete ein, hat eingeschaltet | encender | Schalte bitte den Fernseher ein.
das soziale Netzwerk | die sozialen Netzwerke | la red social | In sozialen Netzwerken verbringe ich zu viel Zeit.
`),
      },
    ],
  },

  // ------------------------------------------------------------------ UA07
  {
    code: 'UA07',
    title: 'Konjunktiv II: cortesía, consejos e irrealidad',
    level: 'B1',
    goal: 'Pedir con cortesía, dar consejos y hablar de deseos y situaciones hipotéticas.',
    writing: {
      title: 'Wenn ich ein Jahr frei hätte …',
      prompt: 'Stellen Sie sich vor, Sie hätten ein Jahr frei und genug Geld. Was würden Sie machen? Schreiben Sie außerdem einem Freund, der sich nicht gesund ernährt und zu wenig schläft, drei höfliche Ratschläge. Beenden Sie den Text mit einem irrealen Wunsch über die Vergangenheit.',
      words: [140, 180],
      points: ["Was Sie in dem Jahr machen würden", "Wohin Sie reisen würden und warum", "Drei höfliche Ratschläge an den Freund", "Ein irrealer Wunsch über die Vergangenheit"],
      structures: ['würde + infinitivo', 'hätte, wäre, könnte, müsste, sollte', 'Wenn … hätte/wäre, würde …', 'Konjunktiv II de pasado: hätte/wäre + Partizip II'],
    },
    alternatives: [
      {
        title: "Leserbrief an die Ärztin",
        prompt: "Eine Zeitschrift hat eine Gesundheitsrubrik. Schreiben Sie an die Ärztin: Sie haben seit Wochen Rückenschmerzen wegen des vielen Sitzens. Bitten Sie höflich um Rat und erzählen Sie, was Sie schon versucht haben.",
        words: [130, 160],
        points: ["Beschwerden und Alltag", "Was Sie schon probiert haben", "Höfliche Fragen", "Was Sie anders machen würden"],
        structures: ["Könnten Sie …? / Würden Sie …?", "Ich hätte gern … / Es wäre nett, wenn …", "sollte para consejos", "Hätte ich … gewusst, …"],
      },
      {
        title: "Die Welt im Jahr 2050",
        prompt: "Schreiben Sie einen Essay: Wie würde die Welt aussehen, wenn wir den Klimawandel stoppen würden? Und was hätten wir früher anders machen sollen?",
        words: [150, 180],
        points: ["Städte und Verkehr", "Arbeit und Energie", "Was wir versäumt haben", "Ihr persönlicher Wunsch"],
        structures: ["Wenn … würde/hätte/wäre, …", "Konjunktiv II de pasado", "Modal en pasado (hätte … sollen)", "als ob + Konjunktiv II"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'Cortesía y consejos',
        theme: 'Gesundheit und Körper',
        grammar: {
          title: 'Konjunktiv II de presente: formas y usos de cortesía',
          intro: 'El Konjunktiv II equivale al condicional español ("haría, podría"). Con la mayoría de verbos se forma con würde + infinitivo; con sein, haben, los modales y algunos verbos frecuentes se usa la forma propia.',
          rules: [
            'würde + infinitivo al final: "Ich würde gern einen Termin vereinbaren."',
            'Formas propias imprescindibles: wäre (sein), hätte (haben), könnte, müsste, dürfte, sollte, wollte; también käme, ginge, wüsste, gäbe.',
            'Formación: Präteritum + Umlaut (hatte → hätte, konnte → könnte, kam → käme). sollte y wollte no llevan Umlaut.',
            'Cortesía: Könnten Sie …? / Würden Sie …? / Hätten Sie …? / Ich hätte gern …',
            'Consejos: Du solltest … / An deiner Stelle würde ich … / Es wäre besser, wenn …',
          ],
          tables: [
            {
              title: 'Conjugación',
              head: ['', 'sein', 'haben', 'können', 'werden (→ würde)'],
              rows: [
                ['ich', 'wäre', 'hätte', 'könnte', 'würde'],
                ['du', 'wär(e)st', 'hättest', 'könntest', 'würdest'],
                ['er/sie/es', 'wäre', 'hätte', 'könnte', 'würde'],
                ['wir', 'wären', 'hätten', 'könnten', 'würden'],
                ['ihr', 'wär(e)t', 'hättet', 'könntet', 'würdet'],
                ['sie/Sie', 'wären', 'hätten', 'könnten', 'würden'],
              ],
            },
          ],
          examples: [
            ['Könnten Sie mir bitte einen Termin für Donnerstag geben?', '¿Podría darme una cita para el jueves?'],
            ['Ich hätte gern etwas gegen Kopfschmerzen.', 'Querría algo para el dolor de cabeza.'],
            ['Du solltest mehr Wasser trinken und früher schlafen gehen.', 'Deberías beber más agua y acostarte antes.'],
            ['An deiner Stelle würde ich zum Arzt gehen.', 'Yo en tu lugar iría al médico.'],
          ],
          traps: [
            '✗ "Ich würde haben" → ✓ "Ich hätte": con haben/sein/modales, la forma propia.',
            '✗ "Ich könnte" para el pasado ("pude") → ✓ "Ich konnte". könnte = podría.',
            '✗ "Du solltest zu gehen" → ✓ "Du solltest gehen": modal sin zu.',
            'würde en la oración con wenn suena pesado: mejor "Wenn ich Zeit hätte, würde ich …" que "Wenn ich Zeit haben würde …".',
          ],
        },
        vocab: vocab(`
die Gesundheit | — (sin plural) | la salud | Sport ist gut für die Gesundheit.
der Termin | die Termine | la cita | Ich hätte gern einen Termin beim Hausarzt.
die Praxis | die Praxen | la consulta (médica) | Die Praxis ist am Mittwochnachmittag geschlossen.
die Erkältung | die Erkältungen | el resfriado | Ich habe eine starke Erkältung.
das Fieber | — (sin plural) | la fiebre | Das Kind hat hohes Fieber.
die Schmerzen | (plural) | los dolores | Ich habe seit gestern Rückenschmerzen.
weh tun (+ Dat.) | tat weh, hat wehgetan | doler | Mir tut der Hals weh.
das Rezept | die Rezepte | la receta (médica/de cocina) | Für dieses Medikament brauchen Sie ein Rezept.
die Apotheke | die Apotheken | la farmacia | Die Apotheke hat bis 20 Uhr geöffnet.
die Tablette | die Tabletten | la pastilla | Nehmen Sie dreimal täglich eine Tablette.
sich ernähren | ernährte sich, hat sich ernährt | alimentarse | Ich versuche, mich gesund zu ernähren.
die Krankschreibung | die Krankschreibungen | la baja médica | Der Arzt hat mir eine Krankschreibung für drei Tage gegeben.
sich verletzen | verletzte sich, hat sich verletzt | lesionarse, hacerse daño | Beim Fußball habe ich mich am Knie verletzt.
der Rücken | die Rücken | la espalda | Vom vielen Sitzen tut mir der Rücken weh.
die Versichertenkarte | die Versichertenkarten | la tarjeta sanitaria | Bitte bringen Sie Ihre Versichertenkarte mit.
der Notfall | die Notfälle | la urgencia | Im Notfall rufen Sie die 112 an.
untersuchen | untersuchte, hat untersucht | examinar, reconocer | Der Arzt hat mich gründlich untersucht.
der Stress | — (sin plural) | el estrés | Zu viel Stress macht krank.
sich entspannen | entspannte sich, hat sich entspannt | relajarse | Beim Yoga kann ich mich gut entspannen.
fit | — | en forma | Durch das Laufen bin ich viel fitter geworden.
`),
      },
      {
        code: 'T02',
        title: 'Deseos e hipótesis (presente y pasado)',
        theme: 'Träume und Zukunft',
        grammar: {
          title: 'Wenn-Sätze irreales, Wunschsätze y Konjunktiv II de pasado',
          intro: 'Para hablar de algo que no es real (o que no ocurrió), se usa el Konjunktiv II en las dos partes de la condición. En pasado: hätte/wäre + Partizip II.',
          rules: [
            'Irreal de presente: Wenn ich mehr Zeit hätte, würde ich Italienisch lernen.',
            'Sin wenn, el verbo pasa a la primera posición: Hätte ich mehr Zeit, würde ich …',
            'Deseos: Wenn ich doch/nur … hätte! · Ich wünschte, ich wäre … · Ich wäre gern …',
            'Irreal de pasado: hätte/wäre + Partizip II: "Wenn ich früher aufgestanden wäre, hätte ich den Zug nicht verpasst."',
            'Con modal en pasado: hätte + infinitivo + infinitivo del modal: "Ich hätte mehr lernen sollen." (doble infinitivo).',
            'als ob / als + Konjunktiv II: "Er tut so, als ob er alles wüsste."',
          ],
          tables: [
            {
              title: 'Presente frente a pasado',
              head: ['', 'Condición (wenn)', 'Consecuencia'],
              rows: [
                ['Presente', 'Wenn ich reich wäre,', 'würde ich um die Welt reisen.'],
                ['Pasado', 'Wenn ich reich gewesen wäre,', 'wäre ich um die Welt gereist.'],
                ['Pasado (haben)', 'Wenn ich Zeit gehabt hätte,', 'hätte ich dich besucht.'],
                ['Pasado + modal', '—', 'Ich hätte dich anrufen müssen.'],
              ],
            },
          ],
          examples: [
            ['Wenn ich in Deutschland leben würde, würde ich jeden Tag Deutsch sprechen.', 'Si viviera en Alemania, hablaría alemán todos los días.'],
            ['Ich wünschte, ich hätte als Kind ein Instrument gelernt.', 'Ojalá hubiera aprendido a tocar un instrumento de niño.'],
            ['Hättest du mir Bescheid gesagt, wäre ich mitgekommen.', 'Si me hubieras avisado, habría ido contigo.'],
            ['Wir hätten früher buchen sollen.', 'Deberíamos haber reservado antes.'],
          ],
          traps: [
            '✗ "Wenn ich hätte Zeit, …" → ✓ "Wenn ich Zeit hätte, …": wenn manda el verbo al final.',
            '✗ "Wenn ich früher gegangen hätte" → ✓ "gegangen wäre": el auxiliar es el mismo que en el Perfekt.',
            '✗ "Ich hätte mehr lernen gesollt" → ✓ "Ich hätte mehr lernen sollen".',
            'wenn irreal ≠ wenn real: "Wenn ich Zeit habe, komme ich" (es posible) / "Wenn ich Zeit hätte, käme ich" (no la tengo).',
          ],
        },
        vocab: vocab(`
der Traum | die Träume | el sueño | Mein Traum ist eine Reise nach Japan.
träumen von (+ Dat.) | träumte, hat geträumt | soñar con | Ich träume von einem Haus am Meer.
der Wunsch | die Wünsche | el deseo | Hast du einen besonderen Wunsch zum Geburtstag?
sich wünschen | wünschte sich, hat sich gewünscht | desear | Ich wünsche mir mehr Freizeit.
die Zukunft | — (sin plural) | el futuro | In Zukunft möchte ich im Ausland arbeiten.
das Ziel | die Ziele | el objetivo, la meta | Mein Ziel ist das Zertifikat B2.
erreichen | erreichte, hat erreicht | alcanzar, lograr | Ich habe mein Ziel erreicht.
die Möglichkeit | die Möglichkeiten | la posibilidad | Es gibt viele Möglichkeiten, Sprachen zu lernen.
die Umwelt | — (sin plural) | el medio ambiente | Wir müssen die Umwelt schützen.
schützen | schützte, hat geschützt | proteger | Bäume schützen vor Lärm.
der Klimawandel | — (sin plural) | el cambio climático | Der Klimawandel ist ein globales Problem.
verändern | veränderte, hat verändert | cambiar, transformar | Die Technik hat unser Leben verändert.
die Rente | die Renten | la jubilación, la pensión | Mit der Rente möchte ich am Meer wohnen.
das Vermögen | die Vermögen | la fortuna, el patrimonio | Mit einem großen Vermögen würde ich eine Stiftung gründen.
der Lottogewinn | die Lottogewinne | el premio de lotería | Was würdest du mit einem Lottogewinn machen?
spenden | spendete, hat gespendet | donar | Ich würde einen Teil des Geldes spenden.
die Weltreise | die Weltreisen | la vuelta al mundo | Nach dem Studium mache ich eine Weltreise.
bereuen | bereute, hat bereut | arrepentirse de | Ich bereue nichts.
die Gelegenheit | die Gelegenheiten | la ocasión, la oportunidad | Das war eine einmalige Gelegenheit.
verwirklichen | verwirklichte, hat verwirklicht | hacer realidad | Sie hat ihren Traum verwirklicht.
`),
      },
    ],
  },

  // ------------------------------------------------------------------ UA08
  {
    code: 'UA08',
    title: 'Passiv: Vorgangspassiv y Zustandspassiv',
    level: 'B1',
    goal: 'Describir procesos, normas e instrucciones donde importa la acción, no quién la hace.',
    writing: {
      title: 'Wie wird das gemacht?',
      prompt: 'Beschreiben Sie einen Prozess aus Ihrem Arbeits- oder Studienalltag (z. B. wie ein Datensatz bereinigt wird, wie ein Paket verschickt wird oder wie man sich in Deutschland anmeldet). Verwenden Sie das Vorgangspassiv im Präsens, Präteritum und Perfekt, mindestens ein Passiv mit Modalverb und zwei Zustandspassiv-Sätze.',
      words: [130, 170],
      points: ["Die einzelnen Schritte in Reihenfolge", "Wer beteiligt ist (von …)", "Was beachtet werden muss", "Das Ergebnis (Zustand)"],
      structures: ['werden + Partizip II', 'Passiv con Modalverb (muss … werden)', 'Perfekt pasivo: ist … worden', 'sein + Partizip II (estado)', 'von / durch'],
    },
    alternatives: [
      {
        title: "Von der Bohne zur Tasse",
        prompt: "Beschreiben Sie für ein Schulprojekt, wie Kaffee produziert wird: vom Anbau über den Transport bis zur Zubereitung im Café.",
        words: [130, 170],
        points: ["Anbau und Ernte", "Verarbeitung und Verpackung", "Transport und Verkauf", "Zubereitung"],
        structures: ["Vorgangspassiv en presente", "Präteritum pasivo (wurde)", "Perfekt pasivo (ist … worden)", "durch / von"],
      },
      {
        title: "Anmeldung in Deutschland",
        prompt: "Ein spanischer Freund zieht nach Berlin. Erklären Sie ihm in einer E-Mail, was bei den Behörden gemacht werden muss und was schon erledigt ist.",
        words: [130, 160],
        points: ["Wohnsitz anmelden", "Steuer-ID und Bankkonto", "Krankenversicherung", "Was Sie schon für ihn vorbereitet haben"],
        structures: ["Passiv con Modalverb (muss … werden)", "Zustandspassiv (ist erledigt)", "man + activa", "sein + zu + Infinitiv"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'Vorgangspassiv: presente, pasado y con modales',
        theme: 'Arbeitsprozesse und Industrie',
        grammar: {
          title: 'werden + Partizip II',
          intro: 'La pasiva de proceso pone en el centro la acción. El objeto de acusativo de la activa pasa a ser sujeto; el agente, si aparece, va con von (+ Dat.) o durch (+ Akk.).',
          rules: [
            'Presente: werden + Partizip II → "Das Paket wird verschickt."',
            'Präteritum: wurde + Partizip II → "Das Paket wurde gestern verschickt."',
            'Perfekt: ist + Partizip II + worden (¡no geworden!) → "Das Paket ist verschickt worden."',
            'Con modal: modal conjugado + Partizip II + werden → "Das Paket muss heute verschickt werden."',
            'Agente: von + persona/causante; durch + medio o proceso. Muchas veces se omite.',
            'Pasiva impersonal (sin sujeto): "Hier wird nicht geraucht." / "Es wird viel gearbeitet."',
          ],
          tables: [
            {
              title: 'Tiempos de la pasiva',
              head: ['Tiempo', 'Activa', 'Pasiva'],
              rows: [
                ['Präsens', 'Die Firma produziert Autos.', 'Autos werden produziert.'],
                ['Präteritum', 'Die Firma produzierte Autos.', 'Autos wurden produziert.'],
                ['Perfekt', 'Die Firma hat Autos produziert.', 'Autos sind produziert worden.'],
                ['Plusquamperfekt', 'Die Firma hatte Autos produziert.', 'Autos waren produziert worden.'],
                ['con modal', 'Die Firma muss Autos produzieren.', 'Autos müssen produziert werden.'],
              ],
            },
          ],
          examples: [
            ['Zuerst werden die Daten gesammelt, dann werden sie bereinigt und analysiert.', 'Primero se recogen los datos, luego se limpian y se analizan.'],
            ['Das Werk wurde 1998 von einem Familienunternehmen gegründet.', 'La fábrica fue fundada en 1998 por una empresa familiar.'],
            ['Die Maschine ist letzte Woche repariert worden.', 'La máquina fue reparada la semana pasada.'],
            ['Der Bericht muss bis Freitag abgegeben werden.', 'El informe tiene que entregarse antes del viernes.'],
          ],
          traps: [
            '✗ "ist repariert geworden" → ✓ "ist repariert worden".',
            '✗ "Das wird von dem Computer gemacht" (medio) → mejor "durch den Computer" o "mit dem Computer".',
            'werden tiene tres usos: verbo pleno ("Ich werde müde"), futuro ("Ich werde kommen") y pasiva ("Es wird gemacht"). Mira qué lo acompaña.',
            'Los verbos con dativo mantienen el dativo: "Mir wurde geholfen" (no "Ich wurde geholfen").',
          ],
        },
        vocab: vocab(`
herstellen | stellte her, hat hergestellt | fabricar, producir | Die Teile werden in Polen hergestellt.
das Werk | die Werke | la fábrica; la obra | Im Werk arbeiten 2000 Menschen.
die Produktion | die Produktionen | la producción | Die Produktion wurde automatisiert.
das Produkt | die Produkte | el producto | Unsere Produkte werden weltweit verkauft.
liefern | lieferte, hat geliefert | entregar, suministrar | Die Ware wird morgen geliefert.
die Lieferung | die Lieferungen | la entrega, el envío | Die Lieferung ist leider verspätet.
verpacken | verpackte, hat verpackt | embalar | Die Bücher werden einzeln verpackt.
prüfen | prüfte, hat geprüft | comprobar, revisar | Jedes Gerät wird vor dem Verkauf geprüft.
die Qualität | die Qualitäten | la calidad | Die Qualität wird ständig kontrolliert.
der Ablauf | die Abläufe | el proceso, el desarrollo | Der Ablauf ist genau festgelegt.
der Schritt | die Schritte | el paso | Im ersten Schritt werden die Daten gesammelt.
der Rohstoff | die Rohstoffe | la materia prima | Rohstoffe werden immer teurer.
die Maschine | die Maschinen | la máquina | Die Maschine muss gewartet werden.
die Wartung | die Wartungen | el mantenimiento | Die Wartung findet jeden Monat statt.
der Auftrag | die Aufträge | el pedido, el encargo | Wir haben einen großen Auftrag bekommen.
der Kunde / die Kundin | die Kunden / die Kundinnen | el cliente / la clienta | Die Kunden werden per E-Mail informiert.
entwickeln | entwickelte, hat entwickelt | desarrollar | Die Software wurde in Berlin entwickelt.
der Vorgang | die Vorgänge | el proceso, el trámite | Der Vorgang dauert etwa zwei Wochen.
automatisieren | automatisierte, hat automatisiert | automatizar | Viele Aufgaben können automatisiert werden.
das Lager | die Lager | el almacén | Die Ware liegt noch im Lager.
`),
      },
      {
        code: 'T02',
        title: 'Zustandspassiv y alternativas a la pasiva',
        theme: 'Behörden und Dienstleistungen',
        grammar: {
          title: 'sein + Partizip II (estado resultante) y man',
          intro: 'El Zustandspassiv describe el RESULTADO de una acción ya terminada: no "se está abriendo", sino "está abierto". En la lengua hablada, man + activa sustituye a menudo a la pasiva.',
          rules: [
            'Zustandspassiv: sein + Partizip II → "Das Formular ist ausgefüllt." (resultado).',
            'Vorgangspassiv (proceso) frente a Zustandspassiv (estado): "Das Büro wird um 8 geöffnet" / "Das Büro ist bis 12 geöffnet".',
            'Pasado del estado: war + Partizip II → "Der Antrag war schon genehmigt."',
            'Alternativa con man: "Man füllt das Formular aus" = "Das Formular wird ausgefüllt".',
            'sein + zu + infinitivo (= muss/kann werden): "Der Antrag ist bis Montag einzureichen." (registro administrativo).',
          ],
          tables: [
            {
              title: 'Proceso, estado y man',
              head: ['Proceso (werden)', 'Estado (sein)', 'Con man'],
              rows: [
                ['Der Pass wird verlängert.', 'Der Pass ist verlängert.', 'Man verlängert den Pass.'],
                ['Die Wohnung wird angemeldet.', 'Die Wohnung ist angemeldet.', 'Man meldet die Wohnung an.'],
                ['Das Amt wird geschlossen.', 'Das Amt ist geschlossen.', 'Man schließt das Amt.'],
              ],
            },
          ],
          examples: [
            ['Der Antrag ist vollständig ausgefüllt und unterschrieben.', 'La solicitud está completamente rellenada y firmada.'],
            ['Das Bürgeramt ist montags von 8 bis 13 Uhr geöffnet.', 'La oficina del ciudadano abre los lunes de 8 a 13.'],
            ['Man muss sich innerhalb von zwei Wochen anmelden.', 'Hay que empadronarse en un plazo de dos semanas.'],
            ['Die Gebühr ist bar oder mit Karte zu bezahlen.', 'La tasa debe pagarse en efectivo o con tarjeta.'],
          ],
          traps: [
            '✗ "Das Fenster wird offen" → ✓ "Das Fenster ist geöffnet" (estado) o "wird geöffnet" (acción).',
            'man es siempre singular y no cambia: "man", "einen" (Akk.), "einem" (Dat.); no se repite con "er".',
            'No todos los participios forman Zustandspassiv: solo si la acción deja un resultado visible ("Das Auto ist repariert" ✓, "Das Lied ist gesungen" suena raro).',
            'sein + zu ≠ haben + zu: "Der Antrag ist auszufüllen" (debe ser rellenado) / "Ich habe den Antrag auszufüllen" (tengo que rellenarlo).',
          ],
        },
        vocab: vocab(`
die Behörde | die Behörden | la administración, el organismo | Bei Behörden braucht man viel Geduld.
das Amt | die Ämter | la oficina pública | Ich muss morgen aufs Amt.
das Bürgeramt | die Bürgerämter | la oficina del ciudadano | Im Bürgeramt kann man den Wohnsitz anmelden.
der Antrag | die Anträge | la solicitud | Ich habe einen Antrag auf Elterngeld gestellt.
beantragen | beantragte, hat beantragt | solicitar (oficialmente) | Den neuen Pass müssen Sie persönlich beantragen.
das Formular | die Formulare | el formulario | Füllen Sie bitte dieses Formular aus.
ausfüllen | füllte aus, hat ausgefüllt | rellenar | Das Formular ist schon ausgefüllt.
unterschreiben | unterschrieb, hat unterschrieben | firmar | Bitte unterschreiben Sie hier.
die Unterschrift | die Unterschriften | la firma | Ohne Unterschrift ist der Vertrag ungültig.
sich anmelden | meldete sich an, hat sich angemeldet | empadronarse, inscribirse | Nach dem Umzug muss man sich anmelden.
die Anmeldung | die Anmeldungen | el empadronamiento, la inscripción | Für die Anmeldung brauchen Sie einen Ausweis.
die Gebühr | die Gebühren | la tasa | Die Gebühr beträgt 37 Euro.
genehmigen | genehmigte, hat genehmigt | aprobar, autorizar | Der Antrag wurde genehmigt.
die Bescheinigung | die Bescheinigungen | el certificado | Ich brauche eine Bescheinigung vom Arbeitgeber.
gültig | — | válido | Ihr Ausweis ist noch zwei Jahre gültig.
verlängern | verlängerte, hat verlängert | prolongar, renovar | Ich muss mein Visum verlängern.
die Öffnungszeiten | (plural) | el horario de apertura | Die Öffnungszeiten stehen auf der Webseite.
die Wartenummer | die Wartenummern | el número de turno | Ziehen Sie bitte eine Wartenummer.
die Steuererklärung | die Steuererklärungen | la declaración de la renta | Die Steuererklärung ist bis Juli abzugeben.
die Unterlagen | (plural) | los documentos | Bringen Sie alle Unterlagen mit.
`),
      },
    ],
  },

  // ------------------------------------------------------------------ UA09
  {
    code: 'UA09',
    title: 'Verben mit Präpositionen y pronombres preposicionales',
    level: 'B1',
    goal: 'Usar los verbos con régimen fijo y sustituir sus complementos con darauf, worauf…',
    writing: {
      title: 'Worüber ich mich ärgere – und worauf ich mich freue',
      prompt: 'Schreiben Sie einen persönlichen Brief an eine Freundin: Worüber haben Sie sich in letzter Zeit geärgert, worauf freuen Sie sich, woran denken Sie oft und wofür interessieren Sie sich gerade? Verwenden Sie mindestens zehn Verben mit Präposition und fünf Pronominaladverbien (darauf, darüber, worauf …).',
      words: [140, 180],
      points: ["Worüber Sie sich geärgert haben", "Worauf Sie sich freuen", "Woran Sie oft denken", "Wofür Sie sich interessieren"],
      structures: ['Verbos con preposición fija', 'da(r)- + preposición', 'wo(r)- + preposición en preguntas', 'darauf, dass … / darauf, … zu + infinitivo'],
    },
    alternatives: [
      {
        title: "Beschwerde an die Hausverwaltung",
        prompt: "Seit Wochen funktioniert die Heizung nicht und die Nachbarn sind laut. Schreiben Sie eine formelle Beschwerde an die Hausverwaltung.",
        words: [140, 170],
        points: ["Worum es geht", "Seit wann und wie oft", "Was Sie schon unternommen haben", "Was Sie erwarten"],
        structures: ["sich beschweren über / sich kümmern um", "darum bitten, dass …", "rechnen mit / warten auf", "Pronominaladverbien (darüber, darauf)"],
      },
      {
        title: "Eine Diskussion im Kurs",
        prompt: "Fassen Sie für den Kursblog eine Diskussion zusammen: Sollte Deutsch in der Schule Pflichtfach sein? Wer hat was gesagt, und welcher Meinung sind Sie?",
        words: [140, 180],
        points: ["Thema und Teilnehmer", "Argumente dafür", "Argumente dagegen", "Eigene Meinung"],
        structures: ["diskutieren über / sprechen über / sich einigen auf", "Worüber …? / Wofür …?", "zustimmen / widersprechen + Dativ", "darauf, dass … / damit, dass …"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'Verbos, adjetivos y sustantivos con preposición fija',
        theme: 'Gefühle und Meinungen',
        grammar: {
          title: 'Régimen preposicional: verbo + preposición + caso',
          intro: 'Muchos verbos van siempre con la misma preposición, que pierde su significado de lugar. Hay que aprender el bloque completo: verbo + preposición + caso (como en español "pensar EN", "soñar CON").',
          rules: [
            'Aprende las parejas como una unidad: "warten auf + Akk.", "sich freuen über + Akk.", "teilnehmen an + Dat.".',
            'Con an, auf, über, in y vor (Wechselpräpositionen) el caso no depende de wo/wohin, hay que memorizarlo. Regla útil: über casi siempre + Akk.; auf casi siempre + Akk.',
            'sich freuen auf (algo futuro) ≠ sich freuen über (algo presente o pasado).',
            'Adjetivos y sustantivos también tienen régimen: "stolz auf", "zufrieden mit", "die Angst vor", "das Interesse an".',
          ],
          tables: [
            {
              title: 'Verbos imprescindibles B1',
              head: ['+ Akkusativ', '+ Dativ'],
              rows: [
                ['warten auf · sich freuen auf/über · sich ärgern über', 'teilnehmen an · sich beschäftigen mit · träumen von'],
                ['denken an · sich erinnern an · sich gewöhnen an', 'Angst haben vor · sich fürchten vor · warnen vor'],
                ['sich interessieren für · sich entscheiden für', 'sprechen mit · telefonieren mit · anfangen mit'],
                ['sich kümmern um · sich bewerben um · bitten um', 'abhängen von · erzählen von · halten von (opinión)'],
                ['sich beschweren über · diskutieren über · lachen über', 'sich verabschieden von · gratulieren zu · passen zu'],
              ],
            },
          ],
          examples: [
            ['Ich freue mich schon auf die Ferien.', 'Ya estoy deseando que lleguen las vacaciones.'],
            ['Er hat sich über den Lärm der Nachbarn beschwert.', 'Se ha quejado del ruido de los vecinos.'],
            ['Was hältst du von dem neuen Chef?', '¿Qué opinas del nuevo jefe?'],
            ['Es hängt vom Wetter ab, ob wir wandern gehen.', 'Depende del tiempo que vayamos de ruta o no.'],
          ],
          traps: [
            '✗ "Ich warte für dich" → ✓ "Ich warte auf dich".',
            '✗ "Ich denke über dich" (= reflexionar sobre ti) cuando quieres decir "pienso en ti" → ✓ "Ich denke an dich".',
            '✗ "Ich interessiere mich in Musik" → ✓ "für Musik".',
            'teilnehmen an + DAT: "Ich nehme am Kurs teil" (no "an den Kurs").',
          ],
        },
        vocab: vocab(`
sich freuen auf (+ Akk.) | freute sich, hat sich gefreut | tener ganas de (algo futuro) | Ich freue mich auf das Wochenende.
sich freuen über (+ Akk.) | freute sich, hat sich gefreut | alegrarse de | Sie hat sich über das Geschenk gefreut.
sich ärgern über (+ Akk.) | ärgerte sich, hat sich geärgert | enfadarse por | Ich ärgere mich über die Verspätung.
warten auf (+ Akk.) | wartete, hat gewartet | esperar a | Wir warten seit einer Stunde auf den Techniker.
denken an (+ Akk.) | dachte, hat gedacht | pensar en | Denk bitte an den Termin morgen!
sich gewöhnen an (+ Akk.) | gewöhnte sich, hat sich gewöhnt | acostumbrarse a | Ich habe mich an das kalte Wetter gewöhnt.
sich interessieren für (+ Akk.) | interessierte sich, hat sich interessiert | interesarse por | Ich interessiere mich für Astronomie.
sich beschweren über (+ Akk.) | beschwerte sich, hat sich beschwert | quejarse de | Die Gäste haben sich über das Essen beschwert.
Angst haben vor (+ Dat.) | hatte Angst, hat Angst gehabt | tener miedo de | Mein Sohn hat Angst vor Hunden.
sich beschäftigen mit (+ Dat.) | beschäftigte sich, hat sich beschäftigt | ocuparse de, dedicarse a | Im Máster beschäftige ich mich mit neuronalen Netzen.
abhängen von (+ Dat.) | hing ab, hat abgehangen | depender de | Das hängt von dir ab.
halten von (+ Dat.) | hielt, hat gehalten | opinar de | Was hältst du von dieser Idee?
stolz auf (+ Akk.) | — | orgulloso de | Ich bin stolz auf meine Tochter.
zufrieden mit (+ Dat.) | — | satisfecho con | Bist du mit dem Ergebnis zufrieden?
enttäuscht von (+ Dat.) | — | decepcionado con | Ich bin von dem Film enttäuscht.
überzeugt von (+ Dat.) | — | convencido de | Ich bin von deinem Plan überzeugt.
sich entscheiden für (+ Akk.) | entschied sich, hat sich entschieden | decidirse por | Wir haben uns für die kleinere Wohnung entschieden.
sich verlassen auf (+ Akk.) | verließ sich, hat sich verlassen | contar con, fiarse de | Auf ihn kann man sich immer verlassen.
die Meinung | die Meinungen | la opinión | Meiner Meinung nach ist das ein Fehler.
neugierig auf (+ Akk.) | — | curioso por | Ich bin neugierig auf das Ergebnis.
`),
      },
      {
        code: 'T02',
        title: 'Pronominaladverbien: darauf, worauf, darauf, dass …',
        theme: 'Kommunikation und Diskussion',
        grammar: {
          title: 'da(r)- y wo(r)- + preposición',
          intro: 'Para no repetir el complemento preposicional de una COSA o una idea se usa da(r) + preposición; para preguntar por él, wo(r) + preposición. Con PERSONAS se mantiene preposición + pronombre.',
          rules: [
            'Cosas/ideas: "Ich warte auf den Bus." → "Ich warte darauf." Pregunta: "Worauf wartest du?"',
            'Personas: "Ich warte auf meine Schwester." → "Ich warte auf sie." Pregunta: "Auf wen wartest du?"',
            'Se añade -r- si la preposición empieza por vocal: darauf, darüber, daran, darin / worauf, worüber, woran.',
            'Anticipan una subordinada o un infinitivo: "Ich freue mich darauf, dass du kommst." / "Ich freue mich darauf, dich zu sehen."',
            'En la lengua hablada se oye "Auf was wartest du?"; en registro cuidado usa "Worauf …?".',
          ],
          tables: [
            {
              title: 'Cosa frente a persona',
              head: ['Verbo', 'Cosa: respuesta / pregunta', 'Persona: respuesta / pregunta'],
              rows: [
                ['denken an', 'daran / Woran denkst du?', 'an ihn / An wen denkst du?'],
                ['sprechen über', 'darüber / Worüber sprecht ihr?', 'über sie / Über wen sprecht ihr?'],
                ['sich kümmern um', 'darum / Worum kümmerst du dich?', 'um ihn / Um wen kümmerst du dich?'],
                ['Angst haben vor', 'davor / Wovor hast du Angst?', 'vor ihm / Vor wem hast du Angst?'],
                ['zufrieden sein mit', 'damit / Womit bist du zufrieden?', 'mit ihr / Mit wem bist du zufrieden?'],
              ],
            },
          ],
          examples: [
            ['Worüber habt ihr in der Besprechung diskutiert? – Darüber, wie wir das Projekt finanzieren.', '¿De qué habéis hablado en la reunión? – De cómo financiar el proyecto.'],
            ['Ich habe nicht damit gerechnet, dass so viele Leute kommen.', 'No contaba con que viniera tanta gente.'],
            ['Kannst du dich bitte darum kümmern, die Getränke zu kaufen?', '¿Puedes encargarte de comprar las bebidas?'],
            ['Wovon hängt deine Entscheidung ab?', '¿De qué depende tu decisión?'],
          ],
          traps: [
            '✗ "Ich denke an es" → ✓ "Ich denke daran".',
            '✗ "Ich warte darauf meine Mutter" (persona) → ✓ "Ich warte auf meine Mutter / auf sie".',
            '✗ "Woauf" → ✓ "Worauf": -r- delante de vocal.',
            'No olvides el da-: "Ich freue mich darauf, dass…" — sin "darauf" la frase suena incompleta con verbos de régimen.',
          ],
        },
        vocab: vocab(`
die Diskussion | die Diskussionen | el debate, la discusión | Die Diskussion dauerte zwei Stunden.
diskutieren über (+ Akk.) | diskutierte, hat diskutiert | debatir sobre | Wir diskutieren über das neue Gesetz.
das Argument | die Argumente | el argumento | Das ist ein starkes Argument.
überzeugen | überzeugte, hat überzeugt | convencer | Deine Argumente haben mich überzeugt.
zustimmen (+ Dat.) | stimmte zu, hat zugestimmt | estar de acuerdo con | Da stimme ich dir völlig zu.
widersprechen (+ Dat.) | widersprach, hat widersprochen | contradecir | Darf ich Ihnen widersprechen?
der Standpunkt | die Standpunkte | el punto de vista | Ich verstehe deinen Standpunkt.
der Vorschlag | die Vorschläge | la propuesta | Ich habe einen Vorschlag.
vorschlagen | schlug vor, hat vorgeschlagen | proponer | Ich schlage vor, dass wir eine Pause machen.
rechnen mit (+ Dat.) | rechnete, hat gerechnet | contar con, esperar | Mit so viel Regen hatte niemand gerechnet.
sich einigen auf (+ Akk.) | einigte sich, hat sich geeinigt | ponerse de acuerdo en | Wir haben uns auf einen Termin geeinigt.
der Kompromiss | die Kompromisse | el compromiso, el acuerdo | Wir müssen einen Kompromiss finden.
das Missverständnis | die Missverständnisse | el malentendido | Das war ein Missverständnis.
reagieren auf (+ Akk.) | reagierte, hat reagiert | reaccionar a | Wie hat er auf die Nachricht reagiert?
antworten auf (+ Akk.) | antwortete, hat geantwortet | responder a | Sie hat noch nicht auf meine E-Mail geantwortet.
sich unterhalten über (+ Akk.) | unterhielt sich, hat sich unterhalten | charlar sobre | Wir haben uns lange über Politik unterhalten.
der Einwand | die Einwände | la objeción | Gibt es Einwände gegen den Plan?
betonen | betonte, hat betont | subrayar, recalcar | Ich möchte betonen, dass das nur meine Meinung ist.
der Gesprächspartner | die Gesprächspartner | el interlocutor | Hör deinem Gesprächspartner aufmerksam zu.
die Stellungnahme | die Stellungnahmen | la toma de postura, el comunicado | Die Firma hat eine Stellungnahme veröffentlicht.
`),
      },
    ],
  },

  // ------------------------------------------------------------------ UA10
  {
    code: 'UA10',
    title: 'Zweiteilige Konnektoren: conectores dobles',
    level: 'B1',
    goal: 'Argumentar con matices: concesiones, sumas, exclusiones y proporciones.',
    writing: {
      title: 'Homeoffice: Fluch oder Segen?',
      prompt: 'Schreiben Sie einen argumentativen Text (Erörterung) über das Homeoffice: Einleitung, Vorteile, Nachteile, eigene Meinung und Schluss. Verwenden Sie zwar … aber, sowohl … als auch, weder … noch, entweder … oder, nicht nur … sondern auch und je … desto.',
      words: [160, 200],
      points: ["Einleitung mit Bezug zur Gegenwart", "Vorteile mit Beispielen", "Nachteile mit Beispielen", "Abgewogene Meinung und Schluss"],
      structures: ['zwar … aber', 'sowohl … als auch / nicht nur … sondern auch', 'weder … noch / entweder … oder', 'je … desto / umso', 'Redemittel: Einerseits … andererseits, Meiner Meinung nach'],
    },
    alternatives: [
      {
        title: "Soziale Netzwerke für Kinder?",
        prompt: "Schreiben Sie eine Erörterung: Sollten soziale Netzwerke erst ab 16 Jahren erlaubt sein?",
        words: [160, 200],
        points: ["Einleitung und aktuelle Situation", "Argumente dafür", "Argumente dagegen", "Ihre Position"],
        structures: ["zwar … aber", "nicht nur … sondern auch", "je … desto", "Redemittel de la Erörterung"],
      },
      {
        title: "Stadt oder Land?",
        prompt: "Ein Magazin fragt seine Leser: Wo lebt es sich besser, in der Stadt oder auf dem Land? Schreiben Sie Ihren Beitrag.",
        words: [160, 200],
        points: ["Wohnen und Kosten", "Arbeit und Verkehr", "Freizeit und Gemeinschaft", "Ihre Entscheidung"],
        structures: ["sowohl … als auch", "weder … noch", "entweder … oder", "einerseits … andererseits"],
      },
    ],
    topics: [
      {
        code: 'T01',
        title: 'zwar … aber, sowohl … als auch, weder … noch',
        theme: 'Gesellschaft und Politik',
        grammar: {
          title: 'Conectores dobles de concesión, suma y negación',
          intro: 'Los conectores de dos partes estructuran el argumento. Lo difícil es el orden de la oración: unos se comportan como adverbios (inversión), otros no cambian el orden.',
          rules: [
            'zwar … aber (sí … pero): zwar en posición I (inversión) o en el Mittelfeld; aber en posición 0. "Zwar ist die Wohnung teuer, aber sie ist zentral." / "Die Wohnung ist zwar teuer, aber zentral."',
            'sowohl … als auch (tanto … como): une palabras o grupos, el verbo va en plural si son sujetos. "Sowohl Kinder als auch Erwachsene …"',
            'weder … noch (ni … ni): ya es negativo, NO lleva nicht ni kein. Si une oraciones, weder y noch provocan inversión: "Ich habe weder Zeit, noch habe ich Lust."',
            'nicht nur … sondern auch (no solo … sino también): sondern en posición 0.',
          ],
          tables: [
            {
              title: 'Significado y posición',
              head: ['Conector', 'Significado', 'Ejemplo'],
              rows: [
                ['zwar … aber', 'concesión', 'Das Gesetz ist zwar umstritten, aber notwendig.'],
                ['sowohl … als auch', 'suma (ambos)', 'Sowohl die Regierung als auch die Opposition stimmen zu.'],
                ['nicht nur … sondern auch', 'suma con énfasis', 'Die Preise steigen nicht nur bei Energie, sondern auch bei Lebensmitteln.'],
                ['weder … noch', 'negación doble', 'Ich habe weder einen Führerschein noch ein Auto.'],
              ],
            },
          ],
          examples: [
            ['Zwar wurden die Steuern gesenkt, aber viele Familien haben trotzdem weniger Geld.', 'Es cierto que se han bajado los impuestos, pero muchas familias siguen teniendo menos dinero.'],
            ['Sowohl in der Stadt als auch auf dem Land fehlen bezahlbare Wohnungen.', 'Tanto en la ciudad como en el campo faltan viviendas asequibles.'],
            ['Die Partei hat weder ein klares Programm noch einen überzeugenden Kandidaten.', 'El partido no tiene ni un programa claro ni un candidato convincente.'],
            ['Nicht nur junge Menschen, sondern auch Rentner nutzen soziale Netzwerke.', 'No solo los jóvenes, sino también los jubilados usan redes sociales.'],
          ],
          traps: [
            '✗ "Ich habe weder keine Zeit noch keine Lust" → ✓ "weder Zeit noch Lust": no doble negación.',
            '✗ "sowohl … und auch" → ✓ "sowohl … als auch".',
            '✗ "Zwar die Wohnung ist teuer" → ✓ "Zwar ist die Wohnung teuer": zwar en posición I provoca inversión.',
            'nicht nur … sondern auch ≠ nicht … sondern (corrección): "Nicht Peter, sondern Paul kommt".',
          ],
        },
        vocab: vocab(`
die Gesellschaft | die Gesellschaften | la sociedad | Die Gesellschaft wird immer älter.
die Regierung | die Regierungen | el gobierno | Die Regierung plant neue Reformen.
die Wahl | die Wahlen | las elecciones; la elección | Im September finden die Wahlen statt.
wählen | wählte, hat gewählt | votar; elegir | Ab 18 darf man in Deutschland wählen.
die Partei | die Parteien | el partido | Welche Partei hast du gewählt?
das Gesetz | die Gesetze | la ley | Das neue Gesetz tritt im Januar in Kraft.
die Steuer | die Steuern | el impuesto | Die Steuern sind dieses Jahr gestiegen.
der Bürger / die Bürgerin | die Bürger / die Bürgerinnen | el ciudadano / la ciudadana | Die Bürger haben gegen den Plan protestiert.
die Demokratie | die Demokratien | la democracia | In einer Demokratie ist die Pressefreiheit wichtig.
die Gleichberechtigung | — (sin plural) | la igualdad de derechos | Die Gleichberechtigung von Frauen und Männern ist ein Grundrecht.
die Armut | — (sin plural) | la pobreza | Armut ist auch in reichen Ländern ein Problem.
die Arbeitslosigkeit | — (sin plural) | el desempleo | Die Arbeitslosigkeit ist leicht gesunken.
die Integration | — (sin plural) | la integración | Sprache ist der Schlüssel zur Integration.
umstritten | — | controvertido | Das Thema ist sehr umstritten.
die Umfrage | die Umfragen | la encuesta | Laut einer Umfrage sind 60 % dafür.
die Mehrheit | die Mehrheiten | la mayoría | Die Mehrheit der Befragten ist zufrieden.
die Minderheit | die Minderheiten | la minoría | Minderheiten müssen geschützt werden.
fordern | forderte, hat gefordert | exigir, reclamar | Die Gewerkschaft fordert höhere Löhne.
der Bundestag | — (sin plural) | el parlamento federal alemán | Der Bundestag hat das Gesetz beschlossen.
das Ehrenamt | die Ehrenämter | el voluntariado | Viele Deutsche engagieren sich im Ehrenamt.
`),
      },
      {
        code: 'T02',
        title: 'entweder … oder, je … desto y Redemittel para argumentar',
        theme: 'Argumentieren: Vor- und Nachteile',
        grammar: {
          title: 'Alternativa, proporción y estructura de la Erörterung',
          intro: 'Para cerrar el nivel B1: elegir entre opciones, expresar proporción ("cuanto más… más…") y organizar un texto argumentativo con las fórmulas que se esperan en el examen.',
          rules: [
            'entweder … oder (o … o): entweder puede ir en posición I (con inversión) o en el Mittelfeld; oder en posición 0. "Entweder fahren wir mit dem Zug, oder wir nehmen das Auto."',
            'je + comparativo … desto/umso + comparativo: la parte con je es subordinada (verbo al final); la de desto lleva inversión. "Je mehr ich übe, desto besser spreche ich."',
            'einerseits … andererseits (por un lado … por otro): adverbios, provocan inversión.',
            'Estructura: Einleitung → Argumente dafür → Argumente dagegen → eigene Meinung → Schluss.',
          ],
          tables: [
            {
              title: 'Redemittel para la Erörterung',
              head: ['Función', 'Fórmulas'],
              rows: [
                ['Introducir', 'Heutzutage wird viel über … diskutiert. / Das Thema … betrifft uns alle.'],
                ['Pro', 'Ein wichtiges Argument dafür ist … / Für … spricht, dass …'],
                ['Contra', 'Dagegen spricht, dass … / Ein Nachteil ist …'],
                ['Opinión', 'Meiner Meinung nach … / Ich bin der Ansicht, dass … / Ich halte … für …'],
                ['Concluir', 'Zusammenfassend lässt sich sagen, dass … / Alles in allem …'],
              ],
            },
          ],
          examples: [
            ['Je länger ich im Homeoffice arbeite, desto mehr fehlen mir die Kollegen.', 'Cuanto más tiempo teletrabajo, más echo de menos a los compañeros.'],
            ['Entweder du hilfst mir jetzt, oder ich mache es allein.', 'O me ayudas ahora, o lo hago solo.'],
            ['Einerseits spart man Zeit, andererseits ist man oft isoliert.', 'Por un lado se ahorra tiempo; por otro, a menudo uno está aislado.'],
            ['Zusammenfassend lässt sich sagen, dass die Vorteile überwiegen.', 'En resumen, puede decirse que predominan las ventajas.'],
          ],
          traps: [
            '✗ "Je mehr ich übe, desto ich spreche besser" → ✓ "desto besser spreche ich": el comparativo va pegado a desto y luego el verbo.',
            '✗ "Je mehr übe ich" → ✓ "Je mehr ich übe": la parte con je es subordinada.',
            'Comparativos irregulares: viel → mehr, gut → besser, gern → lieber, hoch → höher.',
            'No abuses de "Ich denke, dass…": varía con "Ich bin überzeugt, dass…", "Ich halte es für sinnvoll, …".',
          ],
        },
        vocab: vocab(`
der Vorteil | die Vorteile | la ventaja | Ein großer Vorteil ist die Flexibilität.
der Nachteil | die Nachteile | la desventaja | Der Nachteil ist, dass man allein arbeitet.
überwiegen | überwog, hat überwogen | predominar | Meiner Meinung nach überwiegen die Vorteile.
einerseits … andererseits | — | por un lado … por otro | Einerseits ist es billig, andererseits ist es weit weg.
die Ansicht | die Ansichten | la opinión, el parecer | Ich bin der Ansicht, dass wir mehr investieren sollten.
die Folge | die Folgen | la consecuencia | Das hat negative Folgen für die Umwelt.
die Ursache | die Ursachen | la causa | Was ist die Ursache des Problems?
beeinflussen | beeinflusste, hat beeinflusst | influir en | Die Medien beeinflussen unsere Meinung.
fördern | förderte, hat gefördert | fomentar | Die Stadt fördert den Radverkehr.
die Lösung | die Lösungen | la solución | Wir brauchen eine schnelle Lösung.
der Zusammenhang | die Zusammenhänge | la relación, el contexto | In diesem Zusammenhang muss man erwähnen, dass …
zusammenfassend | — | en resumen | Zusammenfassend lässt sich sagen, dass …
die Entwicklung | die Entwicklungen | el desarrollo, la evolución | Die Entwicklung der Technik ist rasant.
sinnvoll | — | sensato, con sentido | Ich halte diese Maßnahme für sinnvoll.
die Maßnahme | die Maßnahmen | la medida | Die Regierung plant neue Maßnahmen.
erwähnen | erwähnte, hat erwähnt | mencionar | Er hat das Problem nicht erwähnt.
die Herausforderung | die Herausforderungen | el reto, el desafío | Die Digitalisierung ist eine große Herausforderung.
der Kritikpunkt | die Kritikpunkte | el punto crítico | Ein Kritikpunkt sind die hohen Kosten.
abwägen | wog ab, hat abgewogen | sopesar | Man muss Vor- und Nachteile abwägen.
schließlich | — | al fin y al cabo; finalmente | Schließlich geht es um unsere Zukunft.
`),
      },
    ],
  },
  ]
