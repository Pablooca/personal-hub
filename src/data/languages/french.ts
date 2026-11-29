/**
 * Francés · Gramática de referencia temática (10 capítulos, apartados A1 → C1).
 * Desde cero: el plan empieza en A1. Las fichas y mazos A1–A2 ya redactados
 * por unidades (french.sheets.ts) se reparten en los capítulos donde encajan.
 */
import { chapter, deck, fromPrompt, fromSheet, sec, vocab, w, type Course, type SheetUnit } from '../../lib/languages.ts'
import { FRENCH_SHEETS } from './french.sheets.ts'

const unit = (code: string): SheetUnit => FRENCH_SHEETS.find((u) => u.code === code)!
const topic = (u: string, t: string) => unit(u).topics.find((x) => x.code === t)!
const sheet = (u: string, t: string) => topic(u, t).grammar
const words = (u: string, t: string) => topic(u, t).vocab
const theme = (u: string, t: string) => topic(u, t).theme
const mainPrompt = (u: string) => unit(u).writing
const altPrompt = (u: string, i: number) => unit(u).alternatives[i]

// =============================================================== Cap. 01
const CAP01 = chapter('Cap01', 'Fonética, ortografía y reglas de lectura', 'Pronunciar bien desde el primer día, leer cualquier palabra y escribir sin faltas de acentos ni homófonos.', {
  sections: [
    fromSheet('A1', sheet('UA01', 'T01')),
    sec('A2', 'Acentos, cedilla y e muda', 'Los acentos franceses no marcan la sílaba tónica (siempre la última): cambian el sonido de la e o distinguen palabras.', `
R: é (agudo) = e cerrada (été); è (grave) = e abierta (mère); ê (circunflejo) = e abierta larga (fête).
R: à, où, là: el grave distingue homógrafos (a/à, ou/où, la/là). El circunflejo suele indicar una s desaparecida (forêt ← foresta, hôpital ← hospital).
R: ç = [s] ante a, o, u (français, garçon, reçu). ë/ï (diéresis): vocales separadas (Noël, maïs).
R: La e sin acento en sílaba abierta suele caer en el habla: samedi [samdi], je ne sais pas [ʒənsɛpa].
R: El acento tónico va SIEMPRE en la última sílaba pronunciada: liberTÉ, univerSI-TÉ, téléPHONE.
T: Acentos | Signo | Valor | Ejemplo
| é | e cerrada | café, étudiant
| è | e abierta | père, très
| ê | e abierta | tête, forêt
| à / ù | distingue palabras | à (a) / a (tiene), où (dónde) / ou (o)
| ç | s ante a/o/u | leçon, ça
E: Où est la forêt ? – Là-bas, à droite. || ¿Dónde está el bosque? – Allí, a la derecha.
E: Le garçon a reçu une leçon de français. || El chico ha recibido una clase de francés.
X: ✗ Acentuar como en español (TÉléphone): en francés la fuerza va al final.
X: ✗ "ou" por "où": "Tu viens ou tu restes ?" (o) / "Où vas-tu ?" (dónde).
`),
    sec('B1', 'Liaison obligatoria, prohibida y facultativa; enchaînement', 'La liaison une palabras dentro de un grupo de sentido. Hay casos obligatorios, prohibidos y libres (estilo más cuidado).', `
R: Obligatoria: determinante + nombre (les‿amis, un‿enfant), pronombre + verbo (nous‿avons, ils‿ont), tras adjetivo antepuesto (un petit‿ami), tras preposiciones y adverbios monosílabos (chez‿eux, très‿important), expresiones fijas (tout‿à fait, de temps‿en temps).
R: Prohibida: tras "et", ante h aspirada (les | héros, en | haut), tras un nombre singular (un étudiant | anglais), tras inversión con -s (ont-ils | eu).
R: Facultativa (registro cuidado): tras verbos (je suis‿allé), tras pas (pas‿encore).
R: Sonidos de la liaison: s/x → [z] (deux‿enfants), d → [t] (un grand‿homme), f → [v] en neuf‿ans, neuf‿heures.
R: Enchaînement: la consonante final pronunciada se une a la vocal siguiente: il‿arrive [i-la-riv], avec‿elle.
T: Liaisons | Tipo | Ejemplo
| obligatoria | les‿enfants, vous‿êtes, très‿utile
| prohibida | et ∅ avec, les ∅ haricots, un savant ∅ anglais
| facultativa | c'est‿important, je vais‿y aller
E: Ils‿ont deux‿enfants et ils habitent chez‿eux. || Tienen dos hijos y viven en su casa.
E: Il est neuf‿heures. || Son las nueve.
X: ✗ "les‿haricots" → ✓ "les | haricots" (h aspirada).
X: ✗ liaison tras "et": "et | elle" nunca [etɛl].
`),
    sec('B2', 'Homófonos gramaticales y concordancias ortográficas', 'Muchos errores escritos franceses son homófonos: suenan igual pero se escriben distinto según la función.', `
R: a (verbo avoir) / à (preposición): sustituye por "avait" → si funciona, es "a".
R: et (y) / est (es); son (su) / sont (son); on / ont; ce / se; ces / ses / c'est / s'est.
R: Participio -é / infinitivo -er: sustituye por "vendu/vendre": "Il faut manger" (vendre), "Il a mangé" (vendu).
R: tout: adverbio invariable (tout petits) salvo ante adjetivo femenino que empieza por consonante (toute petite, toutes contentes).
R: Mayúsculas: no se usan con días, meses, idiomas ni adjetivos de nacionalidad (le français, lundi, mai); sí con gentilicios sustantivos (les Français).
T: Homófonos | Forma | Prueba | Ejemplo
| a / à | avait | Il a faim / Il va à Paris
| et / est | et puis / était | Il est grand et fort
| son / sont | mon / étaient | Son frère et ses amis sont là
| ces / ses | ceux-là / les siens | Ces livres sont à moi ; ses livres sont à lui
| c'est / s'est | cela est / se + est | C'est vrai ; il s'est levé
E: Elle s'est réveillée tôt et c'est elle qui a préparé le café. || Se despertó pronto y fue ella quien preparó el café.
E: Les Français parlent français. || Los franceses hablan francés.
X: ✗ "Il à faim" → ✓ "Il a faim".
X: ✗ "J'ai mangé" ✓ / ✗ "Je vais mangé" → ✓ "Je vais manger" (infinitivo tras otro verbo).
`),
    sec('C1', 'Registros orales y rectificaciones ortográficas', 'Entender el francés hablado real y conocer la ortografía rectificada (1990), hoy recomendada en Francia.', `
R: Habla familiar: caída del ne (je sais pas), elisiones (t'as, y a = il y a, chais pas = je ne sais pas), "on" por "nous".
R: Verlan (inversión de sílabas) en registro juvenil: louche → chelou, femme → meuf, fête → teuf, bizarre → zarbi.
R: Rectificaciones de 1990: sin circunflejo en i/u salvo ambigüedad (connaitre, paraitre, mais "sûr", "dû" lo mantienen), soudure de compuestos (portemonnaie, weekend), plural regular de compuestos (des après-midis), ognon, nénufar.
R: Diferencias de registro escrito/oral: "nous" en lo escrito, "on" en lo oral; "ne … que" (solo) se mantiene en el habla.
T: Registro | Estándar | Familiar
| negación | Je ne sais pas. | Chais pas.
| presentativo | Il y a du monde. | Y a du monde.
| tú | Tu as vu ? | T'as vu ?
| nosotros | Nous partons. | On part.
E: T'as vu ? Y a personne ce soir. || ¿Has visto? Esta noche no hay nadie.
E: Je connais (connaitre) bien ce quartier. || Conozco bien este barrio.
X: Entender ≠ imitar: en un examen escrito mantén "ne … pas" y "il y a".
X: Las dos ortografías (connaître / connaitre) son correctas; sé coherente dentro del mismo texto.
`),
  ],
  decks: [deck('D1', theme('UA01', 'T01'), words('UA01', 'T01'))],
  writings: [
    fromPrompt('A1', mainPrompt('UA01')),
    w('B2', 'Le français et ses pièges', '160-200', 'Rédigez un article pour le blog de votre école de langues : quelles sont les difficultés de prononciation et d’orthographe du français pour un hispanophone, et comment les surmonter ?', 'Les sons difficiles; les lettres muettes et la liaison; les homophones; vos conseils', 'Homophones a/à, et/est, ces/ses; liaison obligatoire/interdite; connecteurs d’abord, ensuite, enfin'),
    w('C1', 'Faut-il simplifier l’orthographe ?', '220-260', 'La réforme de l’orthographe divise les Français. Rédigez un essai argumenté en vous appuyant sur des exemples précis.', 'Contexte de la réforme; arguments pour; arguments contre; position nuancée', 'Registre soutenu; concession (bien que + subjonctif); mise en relief (c’est … que); connecteurs néanmoins, en outre'),
  ],
  exercises: `
choice | A1 | ¿Cómo se pronuncia "ou" en "vous"? | [u] | ou = u española. | [u]; [y]; [o]; [wa]
choice | A1 | ¿Cómo suena "oi" en "moi"? | [wa] | oi = [wa]. | [oi]; [wa]; [o]; [e]
cloze | A2 | ___ est la gare ? (dónde) | Où | où (dónde) lleva acento grave. |
cloze | A2 | Le gar___on est français. | ç | ç = [s] ante a, o, u. |
choice | A2 | ¿Dónde va el acento tónico en "université"? | en la última sílaba | El francés acentúa la última sílaba. | en la primera; en la penúltima; en la última sílaba
choice | B1 | ¿Hay liaison en "les héros"? | no (h aspirada) | La h aspirada impide la liaison. | sí; no (h aspirada)
choice | B1 | ¿Hay liaison tras "et" en "et elle"? | nunca | Prohibida tras et. | siempre; nunca; opcional
cloze | B2 | Il ___ faim et il va ___ Paris. | a à | a (avoir) / à (preposición). |
fix | B2 | Il faut mangé avant de partir. | Il faut manger avant de partir. | Tras "il faut", infinitivo (-er). |
fix | B2 | Ses livres sont à moi, c'est livres sont à lui. | Ces livres sont à moi, ses livres sont à lui. | ces (estos) / ses (sus). |
fix | B2 | J'apprends le Français le Lundi. | J'apprends le français le lundi. | Idiomas y días en minúscula. |
choice | C1 | "Chais pas" en francés estándar es… | Je ne sais pas. | Reducción oral de je ne sais pas. | Je ne sais pas.; Je sais pas encore.; Tu ne sais pas.
choice | C1 | En verlan, "chelou" significa… | louche (raro) | Inversión de sílabas de louche. | cher; louche (raro); chouette
`,
})

// =============================================================== Cap. 02
const CAP02 = chapter('Cap02', 'El sintagma nominal: artículos, género, plural y determinantes', 'Poner siempre el artículo correcto, acertar el género y el plural y manejar posesivos, demostrativos y la negación nominal.', {
  sections: [
    fromSheet('A1', sheet('UA02', 'T01')),
    sec('A2', 'Género, plurales irregulares y negación nominal', 'Pistas para el género por terminación, los plurales que no terminan en -s y la transformación del artículo en la negación.', `
R: Femeninos: -tion, -sion, -té, -ure, -ette, -ence/-ance, -ie (la nation, la liberté, la culture, la chance). Masculinos: -age, -ment, -isme, -eau, -oir (le fromage, le gouvernement, le bureau, le miroir).
R: Excepciones frecuentes: la plage, la page, l'image (f.), la peau, l'eau (f.).
R: Plurales irregulares: -al → -aux (journal → journaux), -eau/-au/-eu → -x (bateaux, jeux), -ail → -aux en algunos (travail → travaux); -s, -x, -z invariables (le prix → les prix). Siete en -ou → -oux: bijoux, cailloux, choux, genoux, hiboux, joujoux, poux.
R: Negación nominal: un/une/des/du/de la → de/d' tras negación: "Je n'ai pas de voiture", "Il ne boit pas d'alcool".
T: Plurales | Singular | Plural | Regla
| le journal | les journaux | -al → -aux
| le château | les châteaux | -eau → -eaux
| le jeu | les jeux | -eu → -eux
| le bijou | les bijoux | 7 en -ou → -oux
| le nez | les nez | -s/-x/-z invariables
| l'œil | les yeux | irregular
E: Il n'y a pas de légumes au marché aujourd'hui. || Hoy no hay verdura en el mercado.
E: Les journaux parlent des nouveaux travaux. || Los periódicos hablan de las nuevas obras.
X: ✗ "les journals" → ✓ "les journaux".
X: ✗ "Je n'ai pas une voiture" → ✓ "Je n'ai pas de voiture".
X: Géneros distintos del español: le lait, le sel, le miel, la mer, la dent, le nez, la couleur (f.), le sang.
`),
    sec('B1', 'Partitivo avanzado, artículo cero y sustantivos compuestos', 'Cuándo de sustituye a des, cuándo desaparece el artículo y cómo hacer el plural de los compuestos.', `
R: des → de ante adjetivo plural antepuesto: "de beaux jours", "de bonnes idées" (en el habla se oye des).
R: Artículo cero: tras sans y ni … ni (sans sucre, ni sucre ni lait), en expresiones con avoir (avoir faim, avoir raison), con avec + abstracto (avec patience), en títulos y enumeraciones.
R: Expresiones de cantidad + de: beaucoup de, peu de, assez de, trop de, un kilo de, une bouteille de. Excepción: bien des, la plupart des.
R: Compuestos: solo se pluralizan nombres y adjetivos: des grands-mères, des chefs-d'œuvre, des tire-bouchons, des après-midi(s).
T: Partitivo y cantidades | Caso | Ejemplo
| cantidad | beaucoup de travail, trop de gens
| adjetivo antepuesto | de nouvelles règles
| sin artículo | un café sans sucre
| excepción | la plupart des étudiants
E: Nous avons passé de bonnes vacances. || Hemos pasado unas buenas vacaciones.
E: Elle travaille avec patience et sans stress. || Trabaja con paciencia y sin estrés.
X: ✗ "beaucoup des amis" → ✓ "beaucoup d'amis".
X: ✗ "la plupart de étudiants" → ✓ "la plupart des étudiants".
`),
    sec('B2', 'Usos del artículo distintos del español y géneros con doble sentido', 'El francés pone artículo donde el español no y al revés; además, algunos sustantivos cambian de significado con el género.', `
R: Partes del cuerpo con artículo determinado: "J'ai mal à la tête", "Il s'est cassé la jambe".
R: Días con le = cada (Le lundi, je nage) / sin artículo = ese día concreto (Lundi, je pars).
R: Países con artículo (la France, le Japon) salvo tras en/de: "Je viens de France", pero "du Japon".
R: Doble género: le livre (libro) / la livre (libra); le tour (vuelta) / la tour (torre); le poste (puesto) / la poste (correos); le mode (modo) / la mode (moda); le manche (mango) / la manche (manga; La Manche); le voile (velo) / la voile (vela).
T: Doble género | Masculino | Femenino
| tour | le tour = la vuelta | la tour = la torre
| poste | le poste = el puesto | la poste = correos
| mode | le mode = el modo | la mode = la moda
| livre | le livre = el libro | la livre = la libra
| voile | le voile = el velo | la voile = la vela
E: Le samedi, je vais à la poste avant de faire un tour. || Los sábados voy a correos antes de dar una vuelta.
E: Il a mal au dos depuis une semaine. || Le duele la espalda desde hace una semana.
X: ✗ "J'ai mal à ma tête" → ✓ "J'ai mal à la tête".
X: ✗ "la mode d'emploi" → ✓ "le mode d'emploi" (las instrucciones).
`),
    sec('C1', 'Matices de determinación y plurales de nombres propios', 'Determinantes en enumeraciones y estilo periodístico, pluralización de nombres propios y extranjerismos.', `
R: Supresión del artículo en enumeraciones y estilo periodístico: "Hommes, femmes, enfants : tous étaient là", "Accord trouvé entre syndicats et patronat".
R: Determinante de "valor": "un certain courage", "un tel projet", "quelque temps", "maint(e)s" (culto: muchos).
R: Nombres propios: invariables los apellidos (les Dupont), variables las dinastías y los nombres usados como comunes (les Bourbons, des Picassos = cuadros).
R: Extranjerismos con plural francés (des sandwichs, des matchs) según la rectificación de 1990; latinismos invariables tradicionales (des maximums / des maxima).
T: Determinantes cultos | Determinante | Ejemplo | Matiz
| un certain | Il faut un certain courage. | cierto
| un tel | Un tel projet coûte cher. | semejante
| quelque | Il y a quelque temps… | algo de (culto)
| maint | à maintes reprises | muchas (literario)
E: Les Martin ont acheté deux Monet aux enchères. || Los Martin compraron dos Monet en una subasta.
E: À maintes reprises, le ministre a refusé de répondre. || En repetidas ocasiones el ministro se negó a responder.
X: ✗ "les Duponts" (apellido) → ✓ "les Dupont".
X: "un tel" concuerda: une telle situation, de tels résultats.
`),
  ],
  decks: [deck('D1', theme('UA02', 'T01'), words('UA02', 'T01'))],
  writings: [
    fromPrompt('A1', mainPrompt('UA02')),
    fromPrompt('A1', altPrompt('UA02', 1)),
    w('B1', 'Mes habitudes alimentaires', '120-150', 'Un magazine de santé vous demande de décrire vos habitudes alimentaires et de les comparer avec celles des Français.', 'Vos repas; ce que vous mangez et ne mangez pas; différences avec la France; ce que vous voulez changer', 'Partitivos y negación (pas de); cantidades + de; de + adjetivo plural antepuesto'),
    w('B2', 'Le gaspillage alimentaire', '170-200', 'Rédigez une lettre au maire de votre ville pour proposer des mesures contre le gaspillage alimentaire dans les cantines et les supermarchés.', 'Le constat; les causes; vos propositions; les bénéfices attendus', 'Artículos con valor general; cantidades; sustantivos con doble género; registro formal (Monsieur le Maire)'),
  ],
  exercises: `
cloze | A1 | Le matin, je bois ___ café avec ___ lait. | du du | Partitivo masculino: du. |
cloze | A1 | J'adore ___ chocolat. | le | Con verbos de gusto: artículo definido. |
fix | A1 | Je mange pain. | Je mange du pain. | El artículo no se omite. |
cloze | A2 | Je n'ai pas ___ voiture. | de | Tras negación: de. |
cloze | A2 | Plural: un journal → des ___ | journaux | -al → -aux. |
choice | A2 | Género de "plage": | la plage | Excepción: -age pero femenino. | le plage; la plage
choice | A2 | Género de "lait": | le lait | En francés es masculino. | le lait; la lait
cloze | B1 | Nous avons passé ___ bonnes vacances. | de | de ante adjetivo plural antepuesto. |
fix | B1 | Il y a beaucoup des touristes. | Il y a beaucoup de touristes. | Cantidad + de. |
cloze | B1 | Un café sans ___, s'il vous plaît. (azúcar) | sucre | Tras sans no hay artículo. |
fix | B2 | J'ai mal à ma tête. | J'ai mal à la tête. | Partes del cuerpo con artículo determinado. |
choice | B2 | "la tour" significa… | la torre | le tour = vuelta; la tour = torre. | la vuelta; la torre; el turno
cloze | B2 | Je vais à ___ poste envoyer un colis. | la | la poste = correos. |
fix | C1 | Les Duponts sont arrivés. | Les Dupont sont arrivés. | Los apellidos son invariables. |
cloze | C1 | Une ___ situation est inacceptable. (semejante) | telle | un tel / une telle concuerda. |
`,
})

// =============================================================== Cap. 03
const CAP03 = chapter('Cap03', 'El adjetivo y el adverbio', 'Hacer concordar y colocar el adjetivo, comparar y formar adverbios.', {
  sections: [
    sec('A1', 'Concordancia y posición del adjetivo', 'El adjetivo concuerda en género y número. La mayoría va detrás del nombre; unos pocos, cortos y frecuentes, delante.', `
R: Femenino: + e (petit → petite); -e no cambia (rouge); -eux → -euse (heureux → heureuse); -if → -ive (sportif → sportive); -er → -ère (cher → chère); -en/-on → -enne/-onne (italien → italienne, bon → bonne).
R: Plural: + s (petits); -eux/-x invariables (heureux); -al → -aux (national → nationaux).
R: Detrás del nombre: colores, nacionalidades, formas, participios (une voiture rouge, un film français).
R: Delante (BANGS: Beauty, Age, Number, Goodness, Size): beau, joli, jeune, vieux, nouveau, bon, mauvais, grand, petit, gros, premier.
T: Femenino del adjetivo | Masculino | Femenino | Regla
| grand | grande | + e
| heureux | heureuse | -eux → -euse
| sportif | sportive | -if → -ive
| cher | chère | -er → -ère
| bon | bonne | duplica la n
| blanc | blanche | irregular
E: J'habite dans une petite maison blanche. || Vivo en una casita blanca.
E: C'est un bon restaurant italien. || Es un buen restaurante italiano.
X: ✗ "une maison petite" → ✓ "une petite maison".
X: ✗ "une fille sportife" → ✓ "une fille sportive".
`),
    sec('A2', 'Adjetivos irregulares y comparativo', 'beau, nouveau y vieux tienen una forma especial ante vocal. La comparación usa plus, moins, aussi … que.', `
R: beau/bel/belle, nouveau/nouvel/nouvelle, vieux/vieil/vieille: forma bel, nouvel, vieil ante nombre masculino que empieza por vocal o h muda (un bel homme, un nouvel ami, un vieil hôtel).
R: Comparativo: plus / moins / aussi + adjetivo + que: "Paris est plus grand que Lyon". Con nombres: plus de / moins de / autant de … que.
R: Irregulares: bon → meilleur (adjetivo), bien → mieux (adverbio), mauvais → plus mauvais / pire.
R: Con verbos: travailler plus que, autant que, moins que.
T: Comparativo | Grado | Adjetivo | Nombre | Verbo
| superioridad | plus … que | plus de … que | plus que
| igualdad | aussi … que | autant de … que | autant que
| inferioridad | moins … que | moins de … que | moins que
E: Mon nouvel appartement est plus lumineux que l'ancien. || Mi nuevo piso es más luminoso que el antiguo.
E: Elle cuisine mieux que moi et ses gâteaux sont meilleurs. || Cocina mejor que yo y sus pasteles son mejores.
X: ✗ "plus bon" → ✓ "meilleur"; ✗ "plus bien" → ✓ "mieux".
X: ✗ "un nouveau ami" → ✓ "un nouvel ami".
`),
    sec('B1', 'Superlativo y adverbios en -ment', 'El superlativo repite el artículo si el adjetivo va detrás. Los adverbios se forman sobre el femenino del adjetivo.', `
R: Superlativo: le/la/les + plus/moins + adjetivo: "la ville la plus belle" o "la plus belle ville"; complemento con de: "le plus grand de France".
R: le meilleur (adjetivo), le mieux (adverbio): "C'est le meilleur film", "C'est elle qui chante le mieux".
R: Adverbios en -ment: femenino + -ment (lente → lentement, heureuse → heureusement); adjetivo en vocal: masculino + -ment (vrai → vraiment, poli → poliment).
R: -ant → -amment, -ent → -emment (pronunciados igual [amɑ̃]): courant → couramment, évident → évidemment.
R: Posición en el passé composé: los adverbios cortos entre auxiliar y participio (j'ai bien dormi, il a déjà fini); los largos en -ment, normalmente detrás (il a parlé lentement).
T: Adverbios | Adjetivo | Adverbio | Regla
| lent / lente | lentement | femenino + ment
| vrai | vraiment | vocal: masculino + ment
| courant | couramment | -ant → -amment
| évident | évidemment | -ent → -emment
| bon / bien | bien | irregular
E: C'est le plus beau souvenir de mon voyage. || Es el recuerdo más bonito de mi viaje.
E: Elle parle couramment trois langues. || Habla tres idiomas con fluidez.
X: ✗ "la ville plus belle" → ✓ "la ville la plus belle".
X: ✗ "évidament" → ✓ "évidemment".
`),
    sec('B2', 'Adjetivos que cambian de sentido según su posición; colores', 'Algunos adjetivos significan otra cosa delante o detrás del nombre. Los colores compuestos o procedentes de nombres no concuerdan.', `
R: Delante = sentido figurado / subjetivo; detrás = sentido literal / objetivo: un grand homme (gran hombre) / un homme grand (alto); mon ancien patron (antiguo) / une maison ancienne (vieja); ma propre voiture (propia) / une voiture propre (limpia); un pauvre homme (desgraciado) / un homme pauvre (sin dinero); cher ami (querido) / un vin cher (caro); la dernière semaine (la última) / la semaine dernière (la pasada).
R: Colores: concuerdan los simples (des robes vertes); NO concuerdan los compuestos (des yeux bleu clair) ni los que vienen de nombres (des chaussures marron, orange, cerise). Excepciones que sí concuerdan: rose, mauve, fauve, pourpre.
T: Cambio de sentido | Adjetivo | Delante | Detrás
| grand | un grand homme = célebre | un homme grand = alto
| ancien | un ancien élève = exalumno | un meuble ancien = antiguo
| propre | ma propre chambre = propia | une chambre propre = limpia
| seul | le seul ami = el único | un homme seul = solo
| dernier | le dernier jour = el último | l'an dernier = el pasado
E: Mon ancien professeur est un homme vraiment grand. || Mi antiguo profesor es un hombre realmente alto.
E: Elle porte des chaussures marron et une écharpe bleu foncé. || Lleva unos zapatos marrones y una bufanda azul oscuro.
X: ✗ "des chaussures marrons" → ✓ "des chaussures marron".
X: ✗ "la dernière semaine" para "la semana pasada" → ✓ "la semaine dernière".
`),
    sec('C1', 'Adverbios cultos y comparación avanzada', 'Recursos del registro culto para matizar intensidad, cantidad y proporción.', `
R: davantage (más, culto: Il faut travailler davantage), guère (apenas: Je ne le vois guère), nullement (en absoluto), quasiment, d'ores et déjà (ya desde ahora), tant bien que mal (mal que bien).
R: Proporción: plus … plus / moins … moins / plus … moins (sin artículo): "Plus on lit, plus on apprend".
R: d'autant plus / moins que (tanto más cuanto que): "C'est d'autant plus grave qu'il était prévenu".
R: de plus en plus / de moins en moins (cada vez más/menos); le moins du monde (en absoluto).
T: Adverbios cultos | Adverbio | Significado | Ejemplo
| davantage | más | Il faut investir davantage.
| ne … guère | apenas | Je n'ai guère le temps.
| nullement | en absoluto | Il n'est nullement responsable.
| d'ores et déjà | ya desde ahora | Les inscriptions sont d'ores et déjà ouvertes.
E: Plus je pratique, moins je fais d'erreurs. || Cuanto más practico, menos errores cometo.
E: La décision est d'autant plus surprenante qu'elle contredit le programme. || La decisión es tanto más sorprendente cuanto que contradice el programa.
X: ✗ "Le plus je lis, le plus j'apprends" → ✓ "Plus je lis, plus j'apprends".
X: ✗ "davantage que" con adjetivo ("davantage grand") → con adjetivos se usa plus.
`),
  ],
  decks: [deck('D1', theme('UA04', 'T01'), words('UA04', 'T01'))],
  writings: [
    w('A1', 'Mon look', '60-80', 'Décrivez comment vous vous habillez pour aller au travail ou à la fac, et le week-end.', 'Les vêtements; les couleurs; vos préférences; ce que vous n’aimez pas', 'Concordancia y posición del adjetivo; colores; j’aime / je préfère'),
    fromPrompt('A2', altPrompt('UA04', 0)),
    w('B1', 'Comparer deux villes', '120-150', 'Comparez votre ville avec une ville française que vous connaissez (ou aimeriez connaître) pour un forum de voyageurs.', 'Taille et ambiance; transports; prix; votre préférence', 'Comparativo y superlativo; meilleur / mieux; adverbios en -ment'),
    w('B2', 'Portrait d’une personne remarquable', '170-200', 'Rédigez le portrait d’une personne qui vous a marqué(e) pour un concours d’écriture.', 'Description physique; caractère; une anecdote; ce qu’elle vous a appris', 'Adjetivos con cambio de sentido (grand homme, ancien élève); colores compuestos; adverbios'),
  ],
  exercises: `
cloze | A1 | Elle est très sporti___. | ve | -if → -ive. |
fix | A1 | J'habite dans une maison petite. | J'habite dans une petite maison. | petit va delante. |
cloze | A2 | C'est un nouv___ ami. | el | nouvel ante vocal. |
fix | A2 | Ce gâteau est plus bon que l'autre. | Ce gâteau est meilleur que l'autre. | bon → meilleur. |
cloze | A2 | Il travaille ___ que moi. (más, verbo) | plus | Con verbos: plus que. |
fix | B1 | C'est la ville plus belle du monde. | C'est la ville la plus belle du monde. | Superlativo pospuesto: se repite el artículo. |
cloze | B1 | Elle parle courant___ espagnol. | amment | -ant → -amment. |
trans | B1 | Forma el adverbio: évident | évidemment | -ent → -emment. |
choice | B2 | "un homme grand" significa… | un hombre alto | Detrás: sentido literal. | un gran hombre; un hombre alto
fix | B2 | Elle a des yeux bleus clairs. | Elle a des yeux bleu clair. | Colores compuestos invariables. |
fix | B2 | J'ai acheté des chaussures marrons. | J'ai acheté des chaussures marron. | Colores de nombres invariables. |
fix | C1 | Le plus je lis, le plus j'apprends. | Plus je lis, plus j'apprends. | Proporción sin artículo. |
choice | C1 | "Je n'ai guère le temps" significa… | apenas tengo tiempo | ne … guère = apenas. | no tengo nunca tiempo; apenas tengo tiempo; tengo todo el tiempo
`,
})

// =============================================================== Cap. 04
const CAP04 = chapter('Cap04', 'El sistema pronominal completo', 'Sustituir cualquier complemento: pronombres sujeto, tónicos, COD/COI, y, en, y el orden de los pronombres dobles.', {
  sections: [
    fromSheet('A1', sheet('UA01', 'T02')),
    sec('A2', 'Pronombres tónicos y objeto directo e indirecto', 'Los pronombres objeto van DELANTE del verbo conjugado (o del infinitivo). El COI sustituye a "à + persona".', `
R: Tónicos: moi, toi, lui, elle, nous, vous, eux, elles (tras preposición, para enfatizar, solos): "chez moi", "Moi, je pense que…", "Qui ? – Lui."
R: COD: me, te, le, la, nous, vous, les: "Tu vois Marie ? – Oui, je la vois."
R: COI (à + persona): me, te, lui, nous, vous, leur: "Tu parles à Paul ? – Oui, je lui parle."
R: Posición: delante del verbo conjugado; en tiempos compuestos, delante del auxiliar (je l'ai vu); con dos verbos, delante del infinitivo (je vais le faire).
R: Negación: alrededor del bloque pronombre + verbo: "Je ne le vois pas", "Je ne l'ai pas vu".
T: Pronombres objeto | Persona | COD | COI | Tónico
| je | me | me | moi
| tu | te | te | toi
| il / elle | le / la | lui | lui / elle
| nous | nous | nous | nous
| vous | vous | vous | vous
| ils / elles | les | leur | eux / elles
E: Ce livre ? Je le lis depuis hier. || ¿Este libro? Lo estoy leyendo desde ayer.
E: J'ai téléphoné à mes parents et je leur ai dit la nouvelle. || Llamé a mis padres y les conté la noticia.
X: ✗ "Je téléphone lui" → ✓ "Je lui téléphone".
X: ✗ "Je leurs parle" → ✓ "Je leur parle": leur pronombre no lleva -s.
X: Verbos con régimen distinto del español: aider quelqu'un (COD: je l'aide), téléphoner à (COI: je lui téléphone), écouter (COD), attendre (COD).
`),
    sec('B1', 'Los pronombres y y en; orden de los pronombres dobles', 'y sustituye a lugares y a "à + cosa"; en sustituye a "de + cosa" y a cantidades. Cuando hay dos pronombres, el orden es fijo.', `
R: y = à + lugar o cosa: "Tu vas à Lyon ? – Oui, j'y vais", "Tu penses à ton examen ? – J'y pense".
R: en = de + cosa, partitivo y cantidades: "Tu veux du café ? – Oui, j'en veux", "Tu as des frères ? – J'en ai deux", "Il revient de Paris ? – Il en revient".
R: Orden: me/te/se/nous/vous → le/la/les → lui/leur → y → en: "Il me le donne", "Je le lui donne", "Il y en a".
R: Imperativo afirmativo: pronombres detrás con guion, moi/toi en vez de me/te: "Donne-le-moi !", "Vas-y !", "Prends-en !". Negativo: orden normal: "Ne me le donne pas".
T: Orden de los pronombres | 1 | 2 | 3 | 4 | 5
| me / te / se / nous / vous | le / la / les | lui / leur | y | en
| Il me le dit. | Je le lui dis. | Il y en a. | Je vous en parle. |
E: Des pommes ? J'en ai acheté un kilo. || ¿Manzanas? He comprado un kilo.
E: Le dossier ? Je te l'envoie demain. || ¿El informe? Te lo envío mañana.
X: ✗ "Je lui le donne" → ✓ "Je le lui donne".
X: ✗ "J'ai deux" (cantidad sin en) → ✓ "J'en ai deux".
X: Personas con de/à: pronombre tónico: "Je pense à elle" (no "j'y pense" para personas), "Je parle de lui".
`),
    sec('B2', 'Pronombres posesivos, demostrativos e indefinidos', 'Sustituyen al sustantivo para no repetirlo y matizan cantidad o identidad.', `
R: Posesivos: le mien / la mienne / les miens / les miennes, le tien, le sien, le nôtre, le vôtre, le leur (con circunflejo en nôtre/vôtre).
R: Demostrativos: celui, celle, ceux, celles + -ci/-là, + de, + relativo: "celui de Paul", "celle que tu veux", "ceux qui partent".
R: Neutros: ceci, cela (ça): "Cela me plaît".
R: Indefinidos: quelqu'un, quelque chose, chacun(e), aucun(e) … ne, personne … ne, rien … ne, plusieurs, certains, n'importe qui/quoi, l'un … l'autre.
T: Posesivos | Poseedor | Masc. sg. | Fem. sg. | Pl.
| je | le mien | la mienne | les miens / les miennes
| tu | le tien | la tienne | les tiens / les tiennes
| il / elle | le sien | la sienne | les siens / les siennes
| nous | le nôtre | la nôtre | les nôtres
| vous | le vôtre | la vôtre | les vôtres
| ils / elles | le leur | la leur | les leurs
E: Ton ordinateur est plus rapide que le mien. || Tu ordenador es más rápido que el mío.
E: Chacun a choisi celui qu'il préférait. || Cada uno eligió el que prefería.
X: ✗ "le mien" para femenino → ✓ "la mienne" (concuerda con lo poseído).
X: ✗ "Aucun étudiant est venu" → ✓ "Aucun étudiant n'est venu".
`),
    sec('C1', 'El pronombre neutro le y usos idiomáticos de en / y', 'Usos finos: le que sustituye a un adjetivo o una frase, y verbos pronominales idiomáticos con en e y.', `
R: le neutro (invariable) sustituye a un adjetivo, una proposición o un infinitivo: "Elle est fatiguée ? – Oui, elle l'est", "Je le sais", "Comme je te l'ai dit".
R: Expresiones con en: s'en aller (irse), en vouloir à qqn (guardar rencor), s'en sortir (salir adelante), en avoir marre (estar harto), s'en faire (preocuparse), en revenir (no dar crédito).
R: Expresiones con y: y tenir (tener mucho interés), s'y prendre (arreglárselas), y être pour quelque chose (tener que ver), il y va de (está en juego).
R: Expresiones con la/les: la ramener (presumir), se la couler douce (vivir tranquilo), l'emporter (ganar).
T: Locuciones pronominales | Locución | Significado | Ejemplo
| s'en aller | irse | Je m'en vais demain.
| en vouloir à | guardar rencor | Je ne t'en veux pas.
| y tenir | tener mucho interés | J'y tiens beaucoup.
| s'y prendre | arreglárselas | Il s'y prend mal.
| l'emporter | ganar, imponerse | Le candidat l'a emporté.
E: Ne t'en fais pas, on va s'en sortir. || No te preocupes, saldremos adelante.
E: Elle était déçue, et elle l'est encore. || Estaba decepcionada y aún lo está.
X: ✗ "Elle est fatiguée ? – Oui, elle est." → ✓ "Oui, elle l'est."
X: ✗ "Je te veux" (= te quiero, deseo) para "te guardo rencor" → ✓ "Je t'en veux".
`),
  ],
  decks: [deck('D1', theme('UA01', 'T02'), words('UA01', 'T02'))],
  writings: [
    fromPrompt('A1', altPrompt('UA01', 0)),
    w('A2', 'Les cadeaux de Noël', '90-110', 'Écrivez à un ami : vous préparez les cadeaux de Noël pour votre famille. Qu’est-ce que vous offrez à qui, et pourquoi ?', 'Parents; frères et sœurs; amis; votre budget', 'COD / COI (le, la, les, lui, leur); pronombres tónicos'),
    w('B1', 'Un objet perdu', '120-150', 'Vous avez perdu votre sac dans le train. Écrivez au service des objets trouvés pour le décrire et expliquer ce qu’il contient.', 'Circonstances; description du sac; contenu; demande', 'Pronombres y / en; orden de pronombres dobles; posesivos'),
    w('B2', 'Conflit entre colocataires', '170-200', 'Rédigez un courriel à votre colocataire pour régler un conflit (ménage, bruit, dépenses) sans vous fâcher.', 'Le problème; vos sentiments; ce que chacun fait; propositions', 'Pronombres posesivos y demostrativos; indefinidos (chacun, aucun); en vouloir à'),
  ],
  exercises: `
cloze | A1 | Je ___ espagnol et tu ___ français. (ser) | suis es | être: je suis, tu es. |
fix | A1 | Je suis 30 ans. | J'ai 30 ans. | La edad va con avoir. |
cloze | A2 | Tu vois Marie ? – Oui, je ___ vois. | la | COD femenino: la. |
cloze | A2 | Tu parles à Paul ? – Oui, je ___ parle. | lui | COI singular: lui. |
fix | A2 | Je téléphone lui ce soir. | Je lui téléphone ce soir. | El pronombre va delante del verbo. |
fix | A2 | Je leurs ai écrit. | Je leur ai écrit. | leur pronombre no lleva -s. |
cloze | B1 | Tu vas à Lyon ? – Oui, j'___ vais demain. | y | y = à + lugar. |
cloze | B1 | Tu as des frères ? – Oui, j'___ ai deux. | en | en con cantidades. |
fix | B1 | Je lui le donne. | Je le lui donne. | Orden: le antes que lui. |
trans | B1 | Imperativo con pronombres: Donne le livre à moi. | Donne-le-moi ! | Imperativo afirmativo: verbo-le-moi. |
cloze | B2 | Ton vélo est plus léger que ___ . (el mío) | le mien | Posesivo masculino singular. |
cloze | B2 | Je prends ___ qui est rouge. (la que) | celle | Demostrativo femenino + relativo. |
fix | B2 | Aucun étudiant est venu. | Aucun étudiant n'est venu. | aucun … ne. |
cloze | C1 | Elle est fatiguée ? – Oui, elle ___ est. | l' | le neutro sustituye al adjetivo. |
choice | C1 | "Je ne t'en veux pas" significa… | no te guardo rencor | en vouloir à = guardar rencor. | no te quiero; no te guardo rencor; no quiero nada
`,
})

// =============================================================== Cap. 05
const CAP05 = chapter('Cap05', 'Preposiciones y régimen preposicional', 'Elegir la preposición de lugar y tiempo, y aprender los verbos y adjetivos con preposición fija.', {
  sections: [
    sec('A1', 'Preposiciones de lugar y contracciones', 'Las preposiciones de lugar más frecuentes y las contracciones obligatorias con le y les.', `
R: à (en, a: lugar puntual, ciudad), en (país femenino, medio), chez (en casa de: chez moi, chez le médecin), dans (dentro de), sur / sous, devant / derrière, entre, à côté de, en face de, près de / loin de.
R: Contracciones: à + le = au, à + les = aux; de + le = du, de + les = des.
R: Ciudades: à Paris; países femeninos y con vocal: en France, en Iran; masculinos: au Japon; plurales: aux États-Unis.
T: Contracciones | Preposición | + le | + la | + l' | + les
| à | au | à la | à l' | aux
| de | du | de la | de l' | des
E: Je suis au bureau, à côté de la gare. || Estoy en la oficina, al lado de la estación.
E: Ce soir, on dîne chez Julie. || Esta noche cenamos en casa de Julie.
X: ✗ "à le cinéma" → ✓ "au cinéma".
X: ✗ "Je vais à la maison de Julie" (posible pero pesado) → ✓ "Je vais chez Julie".
`),
    sec('A2', 'Tiempo y transporte: en, dans, pendant, depuis, il y a', 'El francés distingue con precisión la duración, el plazo y el momento.', `
R: il y a + duración = hace (pasado): "Je suis arrivé il y a deux ans".
R: depuis = desde hace / desde (sigue): "J'habite ici depuis deux ans / depuis 2024".
R: pendant = durante (duración cerrada): "J'ai travaillé pendant trois heures".
R: en + duración = en (tiempo que se tarda): "J'ai fait l'exercice en dix minutes"; dans + duración = dentro de (futuro): "Je pars dans une heure".
R: Transporte: en (vehículo cerrado: en voiture, en train, en avion) / à (montado o a pie: à vélo, à pied, à cheval).
T: Expresiones de tiempo | Preposición | Significado | Ejemplo
| il y a | hace | Il est parti il y a une heure.
| depuis | desde hace | Je t'attends depuis midi.
| pendant | durante | J'ai dormi pendant dix heures.
| en | en (tardar) | Il a lu le livre en deux jours.
| dans | dentro de | Le film commence dans cinq minutes.
E: J'apprends le français depuis trois mois. || Aprendo francés desde hace tres meses.
E: Le train part dans dix minutes, on y va à pied ? || El tren sale dentro de diez minutos, ¿vamos andando?
X: ✗ "Je suis arrivé depuis deux ans" (acción puntual) → ✓ "il y a deux ans".
X: ✗ "en vélo" (frecuente en el habla) → estándar: "à vélo".
`),
    sec('B1', 'Verbos y adjetivos + à / de + infinitivo', 'Muchos verbos introducen el infinitivo con à o con de; hay que aprenderlos con su preposición.', `
R: Sin preposición: aimer, vouloir, pouvoir, devoir, savoir, préférer, espérer, aller, venir.
R: + à: commencer à, continuer à, réussir à, apprendre à, aider qqn à, hésiter à, s'habituer à, penser à.
R: + de: décider de, essayer de, oublier de, arrêter de, finir de, refuser de, accepter de, avoir besoin/envie/peur de, se souvenir de.
R: Adjetivos: être prêt à, être capable de, être content/fier/sûr de, il est facile/difficile de + inf.
T: Régimen del infinitivo | Ø | à | de
| aimer, vouloir, devoir | commencer à | décider de
| savoir, préférer | réussir à | essayer de
| aller, venir | apprendre à | oublier de
| espérer | s'habituer à | arrêter de
E: J'ai décidé d'apprendre à jouer du piano. || He decidido aprender a tocar el piano.
E: Il a enfin réussi à trouver un appartement. || Por fin ha conseguido encontrar un piso.
X: ✗ "J'ai décidé apprendre" → ✓ "J'ai décidé d'apprendre".
X: ✗ "J'essaie à comprendre" → ✓ "J'essaie de comprendre".
`),
    sec('B2', 'Regímenes distintos del español y locuciones prepositivas', 'Verbos cuya preposición no coincide con la española y locuciones de causa, oposición y sustitución.', `
R: Régimen distinto: penser à (pensar en), rêver de (soñar con), se marier avec (casarse con), téléphoner à (llamar a), dépendre de (depender de), s'intéresser à (interesarse por), se fier à (fiarse de), jouer à/de, entrer dans (entrar en), monter dans le train (subir al tren).
R: Sin preposición en francés pero con ella en español: attendre qqn (esperar a), chercher qqch (buscar), écouter, regarder, demander qqch à qqn.
R: Locuciones: grâce à (gracias a, positivo), à cause de (por culpa de), en raison de (debido a), au lieu de (en lugar de), faute de (a falta de), à force de (a fuerza de), quant à (en cuanto a).
T: Régimen contrastivo | Francés | Español
| penser à qqn | pensar en alguien
| rêver de | soñar con
| se marier avec | casarse con
| entrer dans | entrar en
| attendre qqn | esperar a alguien
| s'intéresser à | interesarse por
E: Grâce à ton aide, j'ai réussi l'examen. || Gracias a tu ayuda aprobé el examen.
E: Je rêve de vivre au bord de la mer. || Sueño con vivir junto al mar.
X: ✗ "Je pense en toi" → ✓ "Je pense à toi".
X: ✗ "J'attends à mon frère" → ✓ "J'attends mon frère".
X: grâce à (positivo) ≠ à cause de (negativo): ✗ "grâce à la pluie, le match est annulé".
`),
    sec('C1', 'Preposiciones y locuciones cultas', 'Preposiciones del registro administrativo, jurídico y académico.', `
R: moyennant (mediante, a cambio de), nonobstant (no obstante, a pesar de), hormis / excepté (salvo), à l'insu de (sin que lo sepa), eu égard à (en consideración a), à l'instar de (a semejanza de), en vertu de (en virtud de), au détriment de (en detrimento de), à l'égard de (respecto a), compte tenu de (teniendo en cuenta).
R: Preposiciones con valor temporal culto: dès (desde, en cuanto: dès demain), lors de (con ocasión de), au cours de (en el transcurso de).
R: Sustantivo + à + infinitivo con valor pasivo: "une maison à vendre", "un problème à résoudre".
T: Registro culto | Locución | Significado | Ejemplo
| à l'instar de | a semejanza de | À l'instar de ses voisins, la France…
| à l'insu de | sin que lo sepa | Il est parti à l'insu de tous.
| compte tenu de | teniendo en cuenta | Compte tenu des délais, …
| en vertu de | en virtud de | en vertu de la loi
| lors de | con ocasión de | lors de la réunion
E: Compte tenu de la situation, la réunion est reportée. || Teniendo en cuenta la situación, la reunión se aplaza.
E: À l'instar de nombreux pays, l'Espagne investit dans les énergies renouvelables. || A semejanza de muchos países, España invierte en energías renovables.
X: ✗ "lors que" (= cuando) → ✓ "lorsque" (conjunción) / "lors de" (preposición).
X: "dès" ≠ "des": "dès lundi" (a partir del lunes).
`),
  ],
  decks: [deck('D1', theme('UA02', 'T02'), words('UA02', 'T02'))],
  writings: [
    fromPrompt('A1', altPrompt('UA02', 0)),
    w('A2', 'Depuis que j’habite ici', '90-110', 'Racontez depuis quand vous habitez dans votre ville, ce que vous avez fait il y a un an et ce que vous allez faire dans six mois.', 'Arrivée; changements; activités; projets', 'il y a / depuis / pendant / dans / en; preposiciones de lugar'),
    w('B1', 'Mes résolutions', '120-150', 'Écrivez vos résolutions pour la nouvelle année : ce que vous avez décidé de faire, d’arrêter et d’apprendre.', 'Santé; études; relations; loisirs', 'Verbos + à / de + infinitivo; adjetivos + de'),
    w('B2', 'Lettre de réclamation', '170-200', 'Votre vol a été annulé et la compagnie refuse de vous rembourser. Écrivez une lettre de réclamation.', 'Les faits; les conséquences; vos droits; votre demande', 'Locuciones (à cause de, en raison de, faute de); regímenes verbales; registro formal'),
    w('C1', 'Note de synthèse', '220-260', 'Rédigez une note de synthèse pour votre direction sur la mise en place du télétravail, en vous appuyant sur la législation et les pratiques d’autres entreprises.', 'Contexte; cadre légal; expériences comparables; recommandations', 'Preposiciones cultas (compte tenu de, en vertu de, à l’instar de); nominalización; conectores académicos'),
  ],
  exercises: `
cloze | A1 | Ce soir, je vais ___ cinéma. | au | à + le = au. |
cloze | A1 | Je viens ___ États-Unis. | des | de + les = des. |
cloze | A1 | Elle habite ___ Portugal. | au | País masculino: au. |
cloze | A2 | Je suis arrivé ___ deux ans. (hace) | il y a | il y a = hace. |
cloze | A2 | J'habite ici ___ 2024. | depuis | depuis = desde (sigue). |
cloze | A2 | Le film commence ___ cinq minutes. (dentro de) | dans | dans = dentro de. |
fix | A2 | Je suis arrivé depuis deux ans. | Je suis arrivé il y a deux ans. | Acción puntual: il y a. |
cloze | B1 | J'ai décidé ___ apprendre le piano. | d' | décider de + inf. |
cloze | B1 | Il a réussi ___ trouver un travail. | à | réussir à + inf. |
fix | B1 | J'essaie à comprendre. | J'essaie de comprendre. | essayer de. |
fix | B2 | Je pense en toi. | Je pense à toi. | penser à. |
fix | B2 | J'attends à mon frère. | J'attends mon frère. | attendre + COD. |
choice | B2 | ___ ton aide, j'ai réussi. | Grâce à | Causa positiva: grâce à. | À cause de; Grâce à; Faute de
cloze | C1 | ___ de la situation, la réunion est reportée. (teniendo en cuenta) | Compte tenu | compte tenu de. |
choice | C1 | "à l'insu de tous" significa… | sin que nadie lo supiera | à l'insu de = sin que lo sepa. | a la vista de todos; sin que nadie lo supiera; a favor de todos
`,
})

// =============================================================== Cap. 06
const CAP06 = chapter('Cap06', 'El verbo I: presente, imperativo, modales y perífrasis', 'Conjugar el presente de cualquier verbo, dar instrucciones y usar las perífrasis más útiles.', {
  sections: [
    fromSheet('A1', sheet('UA03', 'T01')),
    fromSheet('A2', sheet('UA03', 'T02')),
    sec('B1', 'Imperativo y perífrasis de tiempo', 'El imperativo tiene tres personas y no lleva sujeto. Tres perífrasis cubren el futuro inmediato, el pasado reciente y la acción en curso.', `
R: Imperativo: tu, nous, vous del presente sin pronombre. Los verbos en -er pierden la -s en tu: "Parle !", "Mange !" (pero "Vas-y", "Manges-en" ante y/en).
R: Irregulares: être → sois, soyons, soyez; avoir → aie, ayons, ayez; savoir → sache; vouloir → veuillez (cortesía).
R: Pronominales: "Lève-toi !", "Ne te lève pas !".
R: Futur proche: aller + inf. ("Je vais partir"); passé récent: venir de + inf. ("Je viens d'arriver"); être en train de + inf. (acción en curso: "Je suis en train de travailler"); être sur le point de + inf. (a punto de).
T: Perífrasis | Perífrasis | Valor | Ejemplo
| aller + inf. | futuro próximo | On va manger dehors.
| venir de + inf. | pasado reciente | Elle vient de partir.
| être en train de | acción en curso | Je suis en train de lire.
| être sur le point de | inminencia | Le film est sur le point de commencer.
E: Ne t'inquiète pas, je suis en train de chercher une solution. || No te preocupes, estoy buscando una solución.
E: Veuillez patienter, s'il vous plaît. || Le rogamos que espere, por favor.
X: ✗ "Manges ta soupe !" → ✓ "Mange ta soupe !".
X: ✗ "Je viens arriver" (= vengo a llegar) → ✓ "Je viens d'arriver".
`),
    sec('B2', 'Verbos con cambios ortográficos y modales con matices', 'Los verbos en -cer, -ger, -yer, -eler, -eter cambian la ortografía. devoir, pouvoir y falloir tienen matices que no coinciden con el español.', `
R: -cer → ç ante a/o (nous commençons); -ger → ge ante a/o (nous mangeons); -yer → i ante e muda (j'envoie, je paie/paye); -eler/-eter → doble consonante (j'appelle, je jette) o è (j'achète, je gèle).
R: devoir: obligación (Je dois partir) y probabilidad (Il doit être malade = debe de estar enfermo).
R: il faut + inf. (obligación general) / il faut que + subj. (personal); il me faut (necesito, culto).
R: Perífrasis aspectuales: se mettre à (ponerse a), faillir + inf. (estar a punto de, en pasado: J'ai failli tomber = casi me caigo), venir à (llegar a, por casualidad), finir par (acabar por).
T: Cambios ortográficos | Verbo | je | nous | ils
| commencer | commence | commençons | commencent
| manger | mange | mangeons | mangent
| payer | paie / paye | payons | paient / payent
| appeler | appelle | appelons | appellent
| acheter | achète | achetons | achètent
E: J'ai failli rater le train ce matin. || Esta mañana casi pierdo el tren.
E: Il doit être chez lui : la lumière est allumée. || Debe de estar en casa: la luz está encendida.
X: ✗ "nous commencons" → ✓ "nous commençons".
X: ✗ "j'apelle" → ✓ "j'appelle".
`),
    sec('C1', 'Construcciones causativas y valores del presente', 'faire + infinitivo y laisser + infinitivo expresan causa y permiso; el presente tiene usos narrativos y generales.', `
R: faire + inf. (causativo): "Je fais réparer ma voiture" (la hago reparar); con pronombre: "Je la fais réparer"; se faire + inf. (pasivo): "Il s'est fait voler son portefeuille".
R: laisser + inf. (permitir): "Laisse-moi parler !"; se laisser + inf.: "Elle s'est laissé convaincre".
R: El participio "fait" seguido de infinitivo es invariable: "Les robes qu'elle a fait faire".
R: Valores del presente: histórico (En 1789, la Révolution éclate), de verdad general (L'eau bout à 100 °C), futuro inmediato (Je pars demain), en condicionales con si.
R: Verbos defectivos e impersonales: falloir (il faut), pleuvoir (il pleut), neiger, s'agir de (il s'agit de).
T: Causativos | Estructura | Ejemplo | Significado
| faire + inf. | Je fais construire une maison. | mando construir
| se faire + inf. | Il s'est fait opérer. | lo operaron
| laisser + inf. | Laisse-le dormir. | déjalo dormir
| se laisser + inf. | Elle s'est laissé tenter. | se dejó tentar
E: Je me suis fait couper les cheveux hier. || Ayer me corté el pelo (en la peluquería).
E: En 1969, l'homme marche sur la Lune. || En 1969 el hombre pisa la Luna.
X: ✗ "J'ai coupé mes cheveux" (= tú mismo) cuando vas a la peluquería → ✓ "Je me suis fait couper les cheveux".
X: ✗ "Les robes qu'elle a faites faire" → ✓ "qu'elle a fait faire" (invariable).
`),
  ],
  decks: [deck('D1', theme('UA03', 'T01'), words('UA03', 'T01'))],
  writings: [
    fromPrompt('A1', mainPrompt('UA03')),
    fromPrompt('A1', altPrompt('UA01', 1)),
    fromPrompt('A1', altPrompt('UA03', 1)),
    w('B1', 'Mode d’emploi', '120-150', 'Un ami français va garder votre appartement. Écrivez-lui toutes les instructions nécessaires (plantes, chat, chauffage, poubelles).', 'Les clés; les animaux et les plantes; les appareils; en cas de problème', 'Imperativo con pronombres; perífrasis (être en train de, venir de); verbos irregulares'),
    w('C1', 'Les services à domicile', '220-260', 'Rédigez un article sur la multiplication des services à domicile (livraison, ménage, réparation) et ce qu’elle révèle de notre société.', 'Le phénomène; les causes; les conséquences sociales; votre analyse', 'faire / se faire + infinitif; présent de vérité générale; registro culto'),
  ],
  exercises: `
cloze | A1 | Nous ___ (parler) français en classe. | parlons | -er: nous parlons. |
cloze | A1 | Ils ___ (finir) à six heures. | finissent | finir: ils finissent. |
cloze | A1 | J'___ (attendre) le bus. | attends | -re: j'attends. |
cloze | A2 | Vous ___ (faire) du sport ? | faites | faire: vous faites. |
cloze | A2 | Ils ___ (aller) à la plage. | vont | aller: ils vont. |
fix | A2 | Je joue la guitare. | Je joue de la guitare. | jouer de + instrumento. |
fix | B1 | Manges ta soupe ! | Mange ta soupe ! | -er pierden la -s en el imperativo tu. |
cloze | B1 | Je ___ d'arriver. (acabo de) | viens | venir de + inf. |
trans | B1 | Acción en curso: Je travaille. | Je suis en train de travailler. | être en train de + inf. |
cloze | B2 | Nous ___ (commencer) à huit heures. | commençons | -cer → ç ante o. |
cloze | B2 | J'___ (appeler) ma mère tous les jours. | appelle | -eler → -elle. |
trans | B2 | "Casi me caigo": | J'ai failli tomber. | faillir + inf. |
trans | C1 | Causativo: Un mécanicien répare ma voiture (yo lo encargo). | Je fais réparer ma voiture. | faire + inf. |
fix | C1 | Les robes qu'elle a faites faire sont belles. | Les robes qu'elle a fait faire sont belles. | fait + infinitivo es invariable. |
`,
})

// =============================================================== Cap. 07
const CAP07 = chapter('Cap07', 'El verbo II: tiempos del pasado y del futuro', 'Contar en pasado eligiendo bien passé composé e imparfait, y hablar del futuro con precisión.', {
  sections: [
    sec('A1', 'Primer pasado y futuro próximo', 'Con el passé composé de diez verbos y aller + infinitivo se puede contar y planear desde el principio.', `
R: Passé composé básico: j'ai mangé, j'ai fait, j'ai vu, j'ai pris, j'ai eu, j'ai été; je suis allé(e), je suis venu(e), je suis parti(e), je suis resté(e).
R: Futuro próximo: aller (presente) + infinitivo: "Demain, je vais visiter le musée".
R: Marcadores: hier, la semaine dernière, l'année dernière / demain, la semaine prochaine, ce soir.
T: Pasado y futuro básicos | Pasado (hier) | Futuro (demain)
| j'ai mangé | je vais manger
| j'ai visité | je vais visiter
| je suis allé(e) | je vais aller
| j'ai fait | je vais faire
E: Hier, j'ai visité Paris et je suis allé au Louvre. || Ayer visité París y fui al Louvre.
E: Ce week-end, je vais faire du vélo. || Este fin de semana voy a montar en bici.
X: ✗ "J'ai allé" → ✓ "Je suis allé(e)".
X: ✗ "Je vais à manger" → ✓ "Je vais manger".
`),
    fromSheet('A2', sheet('UA04', 'T01')),
    fromSheet('A2', sheet('UA04', 'T02')),
    sec('B1', 'Imparfait y contraste con el passé composé', 'El imparfait describe (decorado, costumbres, estados); el passé composé hace avanzar la historia (acciones puntuales).', `
R: Formación: raíz de "nous" en presente + -ais, -ais, -ait, -ions, -iez, -aient (nous finissons → je finissais). Única excepción: être → j'étais.
R: Imparfait: descripciones (Il faisait beau), costumbres (Le dimanche, on allait chez mes grands-parents), acciones en curso interrumpidas (Je dormais quand…).
R: Passé composé: acciones puntuales y sucesivas (Je suis sorti, j'ai pris le bus), con duración cerrada (J'ai vécu trois ans à Rome).
R: Imparfait de cortesía o sugerencia: "Je voulais vous demander…", "Si on allait au cinéma ?".
T: Imparfait | Persona | parler | finir | être
| je | parlais | finissais | étais
| tu | parlais | finissais | étais
| il / elle | parlait | finissait | était
| nous | parlions | finissions | étions
| vous | parliez | finissiez | étiez
| ils / elles | parlaient | finissaient | étaient
E: Quand j'étais petit, je passais l'été en Bretagne. || De pequeño pasaba los veranos en Bretaña.
E: Je regardais la télé quand quelqu'un a sonné. || Estaba viendo la tele cuando alguien llamó.
X: ✗ "Hier, il a fait beau et j'étais au parc toute la journée" mezclas: descripción en imparfait (il faisait beau), duración cerrada en PC (j'ai été / je suis resté).
X: ✗ "nous mangions" con -geions: ✓ "nous mangions" (la raíz es mange-: je mangeais, nous mangions).
X: El imperfecto español y el imparfait coinciden casi siempre; el indefinido español = passé composé.
`),
    sec('B1', 'Futuro simple y quand + futuro', 'El futuro simple se forma sobre el infinitivo. Tras quand, lorsque, dès que, el francés usa futuro (no presente de subjuntivo como el español).', `
R: Formación: infinitivo + -ai, -as, -a, -ons, -ez, -ont (je parlerai, je finirai); -re pierde la e (je prendrai).
R: Raíces irregulares: être → ser-, avoir → aur-, aller → ir-, faire → fer-, venir → viendr-, pouvoir → pourr-, vouloir → voudr-, devoir → devr-, savoir → saur-, voir → verr-, envoyer → enverr-, falloir → il faudra.
R: quand / lorsque / dès que / aussitôt que + futuro: "Quand je serai à Paris, je t'appellerai" (= cuando esté).
R: si + presente → futuro: "S'il pleut, je resterai chez moi" (nunca futuro tras si condicional).
T: Futuros irregulares | Infinitivo | Futuro | Ejemplo
| être | je serai | Je serai là à huit heures.
| avoir | j'aurai | Tu auras le temps.
| aller | j'irai | Nous irons à Nice.
| faire | je ferai | Il fera beau.
| venir | je viendrai | Elles viendront demain.
| voir | je verrai | On verra.
E: Quand j'aurai mon diplôme, je travaillerai à l'étranger. || Cuando tenga el título, trabajaré en el extranjero.
E: Dès que tu arriveras, envoie-moi un message. || En cuanto llegues, mándame un mensaje.
X: ✗ "Quand je suis à Paris (futuro), je t'appellerai" → ✓ "Quand je serai à Paris".
X: ✗ "Si il pleuvra" → ✓ "S'il pleut".
`),
    sec('B2', 'Plus-que-parfait, futur antérieur y concordancia del participio con avoir', 'Tiempos compuestos para la anterioridad y la regla de concordancia del participio con un COD antepuesto.', `
R: Plus-que-parfait: imparfait de avoir/être + participio: "Quand je suis arrivé, le film avait déjà commencé".
R: Futur antérieur: futuro de avoir/être + participio (acción terminada antes de otra futura): "Quand tu auras fini, on partira".
R: Con avoir, el participio concuerda con el COD si va DELANTE: "Les fleurs que j'ai achetées", "Cette lettre, je l'ai écrite hier", "Quelles villes as-tu visitées ?".
R: No hay concordancia con en ni con un COD detrás: "Des pommes, j'en ai mangé", "J'ai acheté des fleurs".
R: Concordancia en el discurso indirecto en pasado: presente → imparfait, PC → PQP, futuro → conditionnel ("Il a dit qu'il viendrait").
T: Concordancia con avoir | Frase | Concordancia | Por qué
| J'ai acheté les fleurs. | no | COD detrás
| Les fleurs que j'ai achetées | sí (-es) | que = les fleurs, delante
| Je les ai vus. | sí (-s) | les delante
| J'en ai mangé. | no | en no provoca concordancia
E: La maison qu'ils avaient construite a été vendue. || La casa que habían construido fue vendida.
E: Dès que j'aurai reçu ta réponse, je réserverai. || En cuanto haya recibido tu respuesta, reservaré.
X: ✗ "Les photos que j'ai pris" → ✓ "Les photos que j'ai prises".
X: ✗ "Il a dit qu'il viendra" (pasado) → ✓ "Il a dit qu'il viendrait".
`),
    sec('C1', 'Passé simple, passé antérieur y valores aspectuales', 'El passé simple es el tiempo de la narración literaria e histórica escrita. Hay que reconocerlo y saber usarlo en tercera persona.', `
R: Formación: -er → -ai, -as, -a, -âmes, -âtes, -èrent (il parla, ils parlèrent); -ir/-re → -is, -is, -it (il finit, il prit); -oir y otros → -us (il eut, il fut, il put, il voulut, il sut).
R: Irregulares: être → il fut, avoir → il eut, faire → il fit, venir → il vint, voir → il vit, naître → il naquit, mourir → il mourut.
R: Passé antérieur: passé simple de avoir/être + participio, tras quand, dès que, après que en narración: "Dès qu'il eut fini, il sortit".
R: Imparfait narratif (estilo periodístico): "Le lendemain, il signait le contrat" (efecto de cierre).
T: Passé simple (3.ª persona) | Infinitivo | il / elle | ils / elles
| parler | parla | parlèrent
| finir | finit | finirent
| prendre | prit | prirent
| être | fut | furent
| avoir | eut | eurent
| venir | vint | vinrent
E: Il ouvrit la porte et découvrit une lettre sur la table. || Abrió la puerta y descubrió una carta sobre la mesa.
E: Lorsqu'elle eut terminé son discours, la salle se leva. || Cuando hubo terminado su discurso, la sala se puso en pie.
X: ✗ "il prenda" → ✓ "il prit".
X: No mezcles passé simple y passé composé en el mismo relato literario.
`),
  ],
  decks: [deck('D1', theme('UA04', 'T02'), words('UA04', 'T02'))],
  writings: [
    w('A1', 'Mon week-end', '50-70', 'Racontez votre week-end à un ami et dites ce que vous allez faire le week-end prochain.', 'Samedi; dimanche; le week-end prochain; avec qui', 'Passé composé básico; futur proche'),
    fromPrompt('A2', mainPrompt('UA04')),
    fromPrompt('A2', altPrompt('UA04', 1)),
    w('B1', 'Souvenir d’enfance', '130-160', 'Racontez un souvenir d’enfance pour un concours de récits : comment était votre vie à cette époque et ce qui s’est passé ce jour-là.', 'Le cadre (lieu, âge, famille); vos habitudes; l’événement; ce que vous en pensez aujourd’hui', 'Imparfait / passé composé; marcadores (un jour, soudain, d’habitude); futur dans le passé'),
    w('B2', 'Lettre à moi-même dans dix ans', '170-200', 'Écrivez une lettre à la personne que vous serez dans dix ans : ce que vous aurez accompli, ce que vous aviez prévu et ce qui aura changé.', 'Votre vie actuelle; vos objectifs; ce que vous aurez réalisé; vos craintes', 'Futur simple / futur antérieur; plus-que-parfait; concordancia del participio'),
    w('C1', 'Nouvelle au passé simple', '230-270', 'Écrivez une courte nouvelle au passé simple qui commence par : « Ce soir-là, personne ne remarqua l’inconnu qui entra dans le café. »', 'Situation initiale; élément perturbateur; péripéties; dénouement', 'Passé simple / imparfait; passé antérieur; vocabulario literario'),
  ],
  exercises: `
fix | A1 | Hier, j'ai allé au cinéma. | Hier, je suis allé au cinéma. | aller forma el PC con être. |
cloze | A1 | Demain, je ___ visiter le musée. (futuro próximo) | vais | aller + infinitivo. |
cloze | A2 | Elle est ___ (partir) à 8 heures. | partie | Con être concuerda con el sujeto. |
cloze | A2 | J'ai ___ (prendre) le train. | pris | prendre → pris. |
fix | A2 | Nous avons arrivé tard. | Nous sommes arrivés tard. | arriver con être. |
cloze | B1 | Quand j'___ (être) petit, j'habitais à Madrid. | étais | Imparfait de être. |
cloze | B1 | Je dormais quand le téléphone ___ (sonner). | a sonné | Acción puntual que interrumpe: PC. |
cloze | B1 | Quand je ___ (être) à Paris, je t'appellerai. | serai | quand + futuro. |
fix | B1 | Si il pleuvra, je resterai chez moi. | S'il pleut, je resterai chez moi. | si + presente → futuro. |
cloze | B1 | Nous ___ (aller) à Nice l'été prochain. | irons | aller → ir-. |
fix | B2 | Les photos que j'ai pris sont belles. | Les photos que j'ai prises sont belles. | COD antepuesto: concordancia. |
cloze | B2 | Quand je suis arrivé, le film ___ déjà commencé. | avait | Plus-que-parfait. |
trans | B2 | Discurso indirecto: Il dit : « Je viendrai. » (pasado: Il a dit…) | Il a dit qu'il viendrait. | futuro → conditionnel. |
cloze | C1 | Il ___ (ouvrir, passé simple) la porte. | ouvrit | passé simple de ouvrir. |
choice | C1 | Passé simple de "venir" (il): | vint | Irregular: il vint. | venit; vint; vena; vinta
`,
})

// =============================================================== Cap. 08
const CAP08 = chapter('Cap08', 'El verbo III: subjuntivo, condicional, pasiva y estilo indirecto', 'Expresar obligación, deseo, duda e hipótesis, y transmitir lo que otros dicen.', {
  sections: [
    sec('A1', 'Condicional de cortesía', 'Tres formas del conditionnel para pedir con cortesía desde el primer día.', `
R: Je voudrais … (querría): "Je voudrais un café".
R: Pourriez-vous … ? / Pourrais-tu … ? (¿podría(s)…?).
R: J'aimerais … (me gustaría): "J'aimerais visiter Paris".
T: Cortesía | Fórmula | Ejemplo
| je voudrais | Je voudrais réserver une table.
| pourriez-vous | Pourriez-vous m'aider ?
| j'aimerais | J'aimerais parler au directeur.
E: Bonjour, je voudrais deux billets pour Lyon. || Buenos días, querría dos billetes para Lyon.
E: Pourriez-vous répéter, s'il vous plaît ? || ¿Podría repetir, por favor?
X: ✗ "Je veux un café" en un bar suena brusco → ✓ "Je voudrais un café".
`),
    sec('A2', 'Obligación y consejo: il faut, devoir, tu devrais', 'Antes del subjuntivo: obligación con infinitivo y consejos con el condicional de devoir.', `
R: il faut + infinitivo (es necesario, hay que): "Il faut réserver".
R: devoir + infinitivo (tener que): "Je dois partir"; negativo: "Tu ne dois pas fumer ici" (prohibición).
R: Consejo: tu devrais / vous devriez + inf.; à ta place, je + condicional.
T: Obligación y consejo | Estructura | Ejemplo
| il faut + inf. | Il faut arriver tôt.
| devoir + inf. | Vous devez remplir ce formulaire.
| tu devrais + inf. | Tu devrais te reposer.
| à ta place | À ta place, je prendrais le train.
E: Il faut boire beaucoup d'eau quand il fait chaud. || Hay que beber mucha agua cuando hace calor.
E: Tu devrais appeler ta mère. || Deberías llamar a tu madre.
X: ✗ "Il faut que réserver" → ✓ "Il faut réserver" (con infinitivo, sin que).
`),
    sec('B1', 'Subjonctif présent', 'El subjuntivo aparece tras verbos y expresiones de obligación, voluntad, sentimiento y duda, y tras ciertas conjunciones.', `
R: Formación: raíz de "ils" en presente + -e, -es, -e, -ions, -iez, -ent (ils finissent → que je finisse). nous/vous = imparfait (que nous finissions).
R: Irregulares: être (que je sois, nous soyons), avoir (que j'aie, nous ayons), aller (que j'aille), faire (que je fasse), pouvoir (que je puisse), savoir (que je sache), vouloir (que je veuille), venir (que je vienne).
R: Usos: obligación (il faut que), voluntad (je veux que, je souhaite que), sentimiento (je suis content que, j'ai peur que), duda (je doute que, je ne pense pas que).
R: Conjunciones: bien que (aunque), pour que / afin que (para que), avant que (antes de que), jusqu'à ce que (hasta que), à condition que, sans que.
R: Mismo sujeto → infinitivo: "Je veux partir" (no "que je parte"); "avant de partir", "pour réussir".
T: Subjonctif présent | Persona | parler | finir | être | avoir | faire
| que je | parle | finisse | sois | aie | fasse
| que tu | parles | finisses | sois | aies | fasses
| qu'il / elle | parle | finisse | soit | ait | fasse
| que nous | parlions | finissions | soyons | ayons | fassions
| que vous | parliez | finissiez | soyez | ayez | fassiez
| qu'ils / elles | parlent | finissent | soient | aient | fassent
E: Il faut que tu viennes à la réunion. || Hace falta que vengas a la reunión.
E: Bien qu'il soit fatigué, il continue à travailler. || Aunque está cansado, sigue trabajando.
X: ✗ "Je pense qu'il soit malade" → ✓ "Je pense qu'il est malade" (penser/croire afirmativo + indicativo).
X: ✗ "après qu'il soit parti" (muy extendido) → norma: "après qu'il est parti" (indicativo).
X: ✗ "Je veux que je parte" → ✓ "Je veux partir".
`),
    sec('B1', 'Conditionnel présent e hipótesis con si', 'El condicional se forma con la raíz del futuro y las terminaciones del imparfait. Las hipótesis siguen esquemas fijos.', `
R: Formación: raíz del futuro + -ais, -ais, -ait, -ions, -iez, -aient: je parlerais, je serais, j'aurais, j'irais, je ferais, je pourrais.
R: Usos: cortesía (Je voudrais), consejo (Tu devrais), deseo (J'aimerais), hipótesis, información no confirmada (Le président serait malade = estaría, según fuentes).
R: si + presente → presente/futuro/imperativo (posible): "Si tu veux, on y va".
R: si + imparfait → conditionnel présent (irreal de presente): "Si j'avais le temps, je voyagerais".
R: Nunca condicional ni futuro detrás de si condicional.
T: Hipótesis | Condición | Consecuencia | Valor
| si + présent | futur / présent | posible
| si + imparfait | conditionnel présent | irreal de presente
| si + plus-que-parfait | conditionnel passé | irreal de pasado (B2)
E: Si j'avais plus de temps, j'apprendrais l'italien. || Si tuviera más tiempo, aprendería italiano.
E: À ta place, je ne dirais rien. || Yo en tu lugar no diría nada.
X: ✗ "Si j'aurais le temps" → ✓ "Si j'avais le temps".
X: El "si" francés no admite el condicional, aunque en español se oiga "si tendría": siempre imparfait.
`),
    sec('B2', 'Subjonctif passé, conditionnel passé, pasiva y estilo indirecto', 'Tiempos compuestos del subjuntivo y del condicional, la voz pasiva y las transformaciones del discurso indirecto.', `
R: Subjonctif passé: subjuntivo de avoir/être + participio (acción anterior): "Je suis content que tu sois venu".
R: Conditionnel passé: condicional de avoir/être + participio; si + plus-que-parfait → conditionnel passé: "Si j'avais su, je serais venu". También reproche (Tu aurais dû me le dire) e información no confirmada en pasado.
R: Pasiva: être (en el tiempo correspondiente) + participio concordado + par/de: "La loi a été votée par le Parlement", "Il est aimé de tous" (estado, sentimiento). Alternativa: on + activa o verbo pronominal (Ça se mange froid).
R: Discurso indirecto en pasado: presente → imparfait, PC → PQP, futuro → conditionnel, futur antérieur → conditionnel passé; aujourd'hui → ce jour-là, demain → le lendemain, hier → la veille, ici → là.
T: Discurso indirecto | Directo | Indirecto (Il a dit que…)
| « Je suis fatigué. » | il était fatigué
| « J'ai fini. » | il avait fini
| « Je partirai demain. » | il partirait le lendemain
| « Viens ! » | (Il m'a dit) de venir
| « Est-ce que tu viens ? » | (Il m'a demandé) si je venais
E: Si tu m'avais prévenu, je serais venu te chercher. || Si me hubieras avisado, habría ido a buscarte.
E: Elle m'a demandé si j'avais reçu son message. || Me preguntó si había recibido su mensaje.
X: ✗ "Si j'aurais su" → ✓ "Si j'avais su".
X: ✗ "Il m'a demandé est-ce que je venais" → ✓ "Il m'a demandé si je venais".
X: ✗ "La décision a été pris" → ✓ "a été prise" (concordancia en la pasiva).
`),
    sec('C1', 'Subjuntivo en relativas y concesivas cultas; matices modales', 'Usos refinados del subjuntivo y del ne explétif propios del francés culto.', `
R: Subjuntivo en relativas: tras superlativo o le seul, le premier, le dernier (C'est le meilleur film que j'aie vu), y para lo deseado pero no seguro (Je cherche quelqu'un qui puisse m'aider).
R: Concesivas cultas + subjuntivo: quoi que (lo que sea que), qui que, où que, quelque … que, si … que (Si difficile que ce soit, …), pour … que.
R: ne explétif (sin valor negativo, culto): après avant que, à moins que, de peur que, craindre que: "Partons avant qu'il ne pleuve".
R: Subjonctif imparfait y plus-que-parfait (literarios): reconocerlos (qu'il fût, qu'il eût fait); en el uso actual se sustituyen por el subjonctif présent/passé.
R: Matices: devoir au conditionnel (Il aurait dû = habría debido), pouvoir (Il aurait pu = podría haber), il se peut que + subj.
T: Subjuntivo culto | Estructura | Ejemplo
| superlativo + relativo | C'est la plus belle ville que je connaisse.
| relativa de deseo | Je cherche un appartement qui soit calme.
| quoi que | Quoi que tu dises, je ne changerai pas d'avis.
| si … que | Si compliqué que ce soit, nous y arriverons.
| ne explétif | Je crains qu'il ne soit trop tard.
E: Quoi qu'il arrive, nous serons là. || Pase lo que pase, estaremos ahí.
E: C'est le seul collègue qui sache utiliser ce logiciel. || Es el único compañero que sabe usar este programa.
X: ✗ "quoique" (aunque, una palabra) ≠ "quoi que" (lo que sea que, dos palabras).
X: El ne explétif no niega: "avant qu'il ne pleuve" = antes de que llueva.
`),
  ],
  decks: [
    deck('D1', 'Le travail et la vie sociale', vocab(`
l'emploi (m.) | les emplois | el empleo | Elle cherche un emploi dans l'informatique.
le poste | les postes | el puesto | Il a obtenu un poste à responsabilités.
l'entreprise (f.) | les entreprises | la empresa | L'entreprise compte deux cents salariés.
le salarié | la salariée | el asalariado | Les salariés ont reçu une prime.
le patron | la patronne | el jefe, el patrón | Mon patron est très exigeant.
le collègue | la collègue | el compañero de trabajo | Je déjeune avec mes collègues.
le salaire | les salaires | el sueldo | Le salaire est versé le 28.
la réunion | les réunions | la reunión | La réunion est reportée à jeudi.
le congé | les congés | el permiso, las vacaciones | Je prends trois jours de congé.
le chômage | — | el paro | Le chômage a baissé cette année.
embaucher | j'embauche | contratar | L'entreprise va embaucher dix personnes.
licencier | je licencie | despedir | Ils ont licencié cinquante employés.
démissionner | je démissionne | dimitir | Elle a démissionné pour créer sa société.
le contrat | les contrats | el contrato | J'ai signé un contrat à durée indéterminée.
le CV | les CV | el currículum | Envoyez votre CV et une lettre de motivation.
l'entretien d'embauche (m.) | les entretiens | la entrevista de trabajo | Mon entretien d'embauche est demain.
le télétravail | — | el teletrabajo | Je fais du télétravail deux jours par semaine.
la grève | les grèves | la huelga | Les conducteurs de train sont en grève.
le syndicat | les syndicats | el sindicato | Le syndicat demande une augmentation.
exiger | j'exige | exigir | Le client exige un remboursement.
souhaiter | je souhaite | desear | Je souhaite que tout se passe bien.
`),
    ),
  ],
  writings: [
    w('A1', 'Au restaurant', '50-70', 'Écrivez un petit dialogue au restaurant : vous réservez, vous commandez et vous demandez l’addition poliment.', 'Réservation; commande; question au serveur; addition', 'je voudrais; pourriez-vous; j’aimerais'),
    w('A2', 'Conseils à un ami stressé', '90-110', 'Un ami est très stressé par son travail. Écrivez-lui un message avec des conseils.', 'Le problème; vos conseils pour le travail; vos conseils pour la santé; une proposition', 'il faut + inf.; tu devrais; à ta place, je…'),
    w('B1', 'Si j’étais ministre…', '140-170', 'Un journal demande à ses lecteurs ce qu’ils feraient s’ils étaient ministre de l’Éducation. Écrivez votre réponse.', 'Constat; trois mesures; pourquoi; ce que vous souhaitez pour l’avenir', 'si + imparfait → conditionnel; subjonctif (il faut que, je souhaite que, pour que)'),
    w('B2', 'Compte rendu de réunion', '170-200', 'Rédigez le compte rendu d’une réunion d’équipe : rapportez ce qui a été dit et ce qui aurait dû être fait.', 'Participants et ordre du jour; interventions; décisions; reproches et suites', 'Discurso indirecto en pasado; voz pasiva; conditionnel passé (aurait dû)'),
    w('C1', 'Lettre ouverte', '230-270', 'Rédigez une lettre ouverte au directeur de votre entreprise pour défendre la semaine de quatre jours, quelles que soient les objections.', 'Contexte; arguments économiques; arguments humains; réponse aux objections', 'Subjuntivo en relativas y concesivas (quoi que, si … que); ne explétif; registro soutenu'),
  ],
  exercises: `
cloze | A1 | Je ___ un café, s'il vous plaît. (cortesía) | voudrais | Conditionnel de vouloir. |
fix | A2 | Il faut que réserver une table. | Il faut réserver une table. | il faut + infinitivo. |
cloze | A2 | Tu ___ te reposer. (deberías) | devrais | Conditionnel de devoir. |
cloze | B1 | Il faut que tu ___ (venir) demain. | viennes | Subjuntivo de venir. |
cloze | B1 | Bien qu'il ___ (être) fatigué, il travaille. | soit | bien que + subjuntivo. |
fix | B1 | Je pense qu'il soit malade. | Je pense qu'il est malade. | penser afirmativo + indicativo. |
fix | B1 | Je veux que je parte. | Je veux partir. | Mismo sujeto: infinitivo. |
fix | B1 | Si j'aurais le temps, je voyagerais. | Si j'avais le temps, je voyagerais. | si + imparfait. |
trans | B1 | Hipótesis irreal: Je n'ai pas d'argent. Je n'achète pas de voiture. | Si j'avais de l'argent, j'achèterais une voiture. | si + imparfait → conditionnel. |
fix | B2 | Si j'aurais su, je serais venu. | Si j'avais su, je serais venu. | si + plus-que-parfait. |
trans | B2 | Pasiva: Le Parlement a voté la loi. | La loi a été votée par le Parlement. | être + participio concordado. |
trans | B2 | Indirecto: Il a dit : « Je partirai demain. » | Il a dit qu'il partirait le lendemain. | futuro → conditionnel; demain → le lendemain. |
cloze | C1 | C'est le meilleur film que j'___ (voir) cette année. | aie vu | Superlativo + relativa: subjuntivo (passé). |
cloze | C1 | ___ tu dises, je ne changerai pas d'avis. (lo que sea que) | Quoi que | quoi que + subjuntivo. |
choice | C1 | "Je crains qu'il ne soit trop tard" significa… | temo que sea demasiado tarde | ne explétif: no niega. | temo que no sea tarde; temo que sea demasiado tarde
`,
})

// =============================================================== Cap. 09
const CAP09 = chapter('Cap09', 'Sintaxis de la oración simple y compuesta', 'Preguntar, negar y unir oraciones con relativos y subordinadas de todo tipo.', {
  sections: [
    fromSheet('A1', sheet('UA02', 'T02')),
    sec('A2', 'Coordinación y conectores simples', 'Unir ideas con conjunciones y conectores frecuentes.', `
R: Coordinación: et, mais, ou, donc, car (car es escrito: "parce que" en el habla).
R: Causa: parce que (respuesta a pourquoi), comme (al principio: Comme il pleut, …).
R: Tiempo y orden: quand, puis, ensuite, après, alors.
R: Contraste: mais, par contre (habla), pourtant (sin embargo).
T: Conectores simples | Conector | Ejemplo
| parce que | Je reste parce que je suis malade.
| comme | Comme il pleut, je prends un taxi.
| donc | Il est tard, donc je rentre.
| quand | Quand je rentre, je cuisine.
| mais | C'est cher, mais c'est bon.
E: Pourquoi tu apprends le français ? – Parce que je veux vivre à Lyon. || ¿Por qué aprendes francés? – Porque quiero vivir en Lyon.
E: Comme j'étais fatigué, je suis rentré tôt. || Como estaba cansado, volví pronto.
X: ✗ "Parce que il pleut, je reste" al principio → ✓ "Comme il pleut, je reste".
X: parce que → parce qu' ante vocal: "parce qu'il pleut".
`),
    sec('B1', 'Relativos simples: qui, que, où, dont', 'Cuatro relativos cubren la mayoría de los casos. dont sustituye a "de + nombre".', `
R: qui = sujeto: "La femme qui parle est ma prof".
R: que = COD: "Le livre que je lis est passionnant" (que → qu' ante vocal; qui nunca se apostrofa).
R: où = lugar y tiempo: "La ville où je suis né", "le jour où je t'ai rencontré".
R: dont = complemento con de (verbo, adjetivo o nombre): "Le film dont je te parle" (parler de), "La personne dont je suis fier" (fier de), "Un ami dont le père est médecin".
T: Relativos simples | Relativo | Función | Ejemplo
| qui | sujeto | L'homme qui travaille ici…
| que | objeto directo | La série que je regarde…
| où | lugar / tiempo | Le café où on s'est vus…
| dont | de + nombre | Le projet dont il est responsable…
E: C'est le restaurant où nous avons dîné et dont je t'ai parlé. || Es el restaurante donde cenamos y del que te hablé.
E: La personne qui m'a aidé est partie. || La persona que me ayudó se ha ido.
X: ✗ "Le film que je te parle" → ✓ "Le film dont je te parle".
X: ✗ "le jour quand" → ✓ "le jour où".
X: ✗ "qu'il" por "qui" sujeto: "L'homme qui est là" (no "qu'est là").
`),
    sec('B1', 'Subordinadas de tiempo, causa, finalidad y consecuencia', 'Conjunciones con indicativo, con subjuntivo y equivalentes con infinitivo.', `
R: Tiempo + indicativo: quand, lorsque, pendant que, depuis que, dès que, après que; + subjuntivo: avant que, jusqu'à ce que, en attendant que.
R: Causa: parce que, puisque (ya que, causa conocida), comme, étant donné que, vu que.
R: Finalidad: pour que / afin que + subjuntivo; pour / afin de + infinitivo (mismo sujeto).
R: Consecuencia: si bien que, de sorte que, tellement … que, si … que + indicativo.
T: Subordinadas | Tipo | + indicativo | + subjuntivo / infinitivo
| tiempo | quand, dès que, pendant que | avant que + subj. / avant de + inf.
| causa | parce que, puisque, comme | —
| finalidad | — | pour que + subj. / pour + inf.
| consecuencia | si bien que, tellement … que | —
E: Puisque tu es là, aide-moi un peu. || Ya que estás aquí, ayúdame un poco.
E: Je t'explique pour que tu comprennes. || Te lo explico para que lo entiendas.
X: ✗ "pour que je réussisse" con el mismo sujeto (Je travaille pour que je réussisse) → ✓ "Je travaille pour réussir".
X: ✗ "avant que partir" → ✓ "avant de partir".
`),
    sec('B2', 'Relativos compuestos y condicionales sin si', 'lequel y sus contracciones tras preposición; ce qui/ce que/ce dont; otras formas de expresar la condición.', `
R: lequel, laquelle, lesquels, lesquelles tras preposición (cosas; también personas): "La raison pour laquelle je pars", "l'outil avec lequel je travaille".
R: Contracciones: à + lequel = auquel/auxquels/auxquelles; de + lequel = duquel (sobre todo con locuciones: près duquel, à côté duquel).
R: Personas tras preposición: qui (la personne avec qui je travaille).
R: ce qui / ce que / ce dont (lo que): "Ce qui m'intéresse, c'est…", "Dis-moi ce que tu veux", "C'est ce dont j'ai besoin".
R: Condición sin si: au cas où + conditionnel (Au cas où il pleuvrait…), à condition que / pourvu que / à moins que + subjuntivo, en cas de + nombre, gérondif (En partant tôt, tu arriveras à l'heure).
T: Relativos compuestos | Preposición | Masc. | Fem. | Plural
| (sin) | lequel | laquelle | lesquel(le)s
| à | auquel | à laquelle | auxquel(le)s
| de | duquel | de laquelle | desquel(le)s
E: Le projet auquel je participe est financé par l'Europe. || El proyecto en el que participo lo financia Europa.
E: Au cas où tu aurais besoin d'aide, appelle-moi. || Por si necesitaras ayuda, llámame.
X: ✗ "Le projet à lequel" → ✓ "Le projet auquel".
X: ✗ "Je ne sais pas qu'est-ce que tu veux" → ✓ "Je ne sais pas ce que tu veux".
`),
    sec('C1', 'Puesta de relieve, inversión estilística y construcciones de participio', 'Recursos de la prosa culta para enfatizar, cohesionar y condensar.', `
R: Mise en relief: c'est … qui (sujeto) / c'est … que (resto): "C'est elle qui a raison", "C'est demain que je pars"; ce qui …, c'est … ("Ce qui me frappe, c'est son calme").
R: Inversión tras ciertos adverbios en posición inicial (culto): à peine, aussi (= por tanto), peut-être, sans doute, ainsi: "Peut-être viendra-t-il", "Aussi faut-il agir vite".
R: Gerundio (en + participio presente, mismo sujeto: modo, simultaneidad, condición): "En travaillant dur, tu réussiras".
R: Participio presente (escrito, sin en, invariable): "Les étudiants ayant réussi l'examen…". Proposición participial absoluta: "Le travail terminé, nous sommes partis".
T: Estilo culto | Recurso | Ejemplo
| mise en relief | C'est ce projet qui nous intéresse.
| inversión | À peine était-il arrivé qu'il repartit.
| gérondif | Il a appris le français en regardant des séries.
| participio absoluto | La décision prise, la séance fut levée.
E: C'est en lisant beaucoup qu'on enrichit son vocabulaire. || Es leyendo mucho como se enriquece el vocabulario.
E: Sans doute a-t-il oublié notre rendez-vous. || Seguramente ha olvidado nuestra cita.
X: ✗ "C'est moi qui a raison" → ✓ "C'est moi qui ai raison" (el verbo concuerda con moi).
X: ✗ "En arrivant à la gare, le train était parti" (sujetos distintos) → ✓ "Quand je suis arrivé à la gare, le train était parti".
`),
  ],
  decks: [deck('D1', theme('UA03', 'T02'), words('UA03', 'T02'))],
  writings: [
    w('A1', 'Questions à mon correspondant', '50-70', 'Écrivez un e-mail à votre nouveau correspondant : présentez-vous brièvement et posez-lui huit questions.', 'Présentation; questions sur sa famille; questions sur ses loisirs; proposition', 'Preguntas (est-ce que, inversión); negación'),
    fromPrompt('A2', altPrompt('UA03', 0)),
    w('B1', 'Le lieu de mes vacances idéales', '130-160', 'Décrivez pour un blog de voyage le lieu où vous aimeriez passer vos vacances idéales et les personnes avec qui vous partiriez.', 'Le lieu; ce qu’on y fait; les personnes; pourquoi', 'Relativos qui, que, où, dont; subordinadas de causa y finalidad'),
    w('B2', 'Les raisons de mon choix', '170-200', 'Expliquez dans une lettre de motivation les raisons pour lesquelles vous voulez faire un stage dans une entreprise française.', 'Votre profil; l’entreprise; les missions auxquelles vous voulez participer; vos atouts', 'Relativos compuestos (pour laquelle, auxquelles); ce qui / ce que; condicionales sin si'),
    w('C1', 'Éditorial', '230-270', 'Rédigez l’éditorial d’un journal étudiant sur la place de l’intelligence artificielle à l’université.', 'Constat; enjeux; risques; prise de position', 'Mise en relief; inversión estilística; gerundio y participio absoluto'),
  ],
  exercises: `
fix | A1 | Je ne parle allemand. | Je ne parle pas allemand. | ne … pas rodea al verbo. |
fix | A1 | Je n'ai pas un vélo. | Je n'ai pas de vélo. | Tras negación: de. |
cloze | A1 | Il n'y a ___ dans la salle. (nadie) | personne | ne … personne. |
fix | A2 | Parce que il pleut, je reste à la maison. | Comme il pleut, je reste à la maison. | Causa al principio: comme. |
cloze | B1 | Le livre ___ je lis est passionnant. | que | que = COD. |
cloze | B1 | La femme ___ parle est ma prof. | qui | qui = sujeto. |
fix | B1 | Le film que je te parle est génial. | Le film dont je te parle est génial. | parler de → dont. |
cloze | B1 | Le jour ___ je t'ai rencontré, il pleuvait. | où | où con tiempo. |
fix | B1 | Je travaille pour que je réussisse. | Je travaille pour réussir. | Mismo sujeto: pour + infinitivo. |
cloze | B2 | Le projet ___ je participe est européen. (participar en) | auquel | à + lequel = auquel. |
cloze | B2 | C'est la raison pour ___ je pars. | laquelle | Preposición + laquelle. |
fix | B2 | Je ne sais pas qu'est-ce que tu veux. | Je ne sais pas ce que tu veux. | Interrogativa indirecta: ce que. |
fix | C1 | C'est moi qui a raison. | C'est moi qui ai raison. | Concordancia con moi. |
trans | C1 | Gerundio: Il a appris le français. Il regardait des séries. | Il a appris le français en regardant des séries. | en + participio presente. |
trans | C1 | Inversión: Il viendra peut-être. (peut-être al principio) | Peut-être viendra-t-il. | Adverbio inicial + inversión. |
`,
})

// =============================================================== Cap. 10
const CAP10 = chapter('Cap10', 'Estilo avanzado, conectores y léxico contrastivo', 'Argumentar con precisión, escribir en registro académico y evitar los falsos amigos del español.', {
  sections: [
    sec('A1', 'Dar una opinión sencilla', 'Las primeras fórmulas para opinar y reaccionar.', `
R: Je pense que…, Je trouve que…, Pour moi, …
R: J'aime / Je n'aime pas / J'adore / Je déteste + artículo definido o infinitivo.
R: Reaccionar: Je suis d'accord. / Je ne suis pas d'accord. / Moi aussi. / Moi non plus.
T: Opinar | Función | Fórmula
| opinión | Je pense que c'est intéressant.
| acuerdo | Je suis d'accord avec toi.
| desacuerdo | Je ne suis pas d'accord.
| también / tampoco | Moi aussi. / Moi non plus.
E: Je trouve que ce film est trop long. || Me parece que esta película es demasiado larga.
E: Je n'aime pas le café. – Moi non plus. || No me gusta el café. – A mí tampoco.
X: ✗ "Moi aussi" tras una negación → ✓ "Moi non plus".
`),
    sec('A2', 'Ordenar y enriquecer el discurso', 'Conectores para ordenar ideas, añadir información y poner ejemplos.', `
R: Orden: d'abord, ensuite, puis, enfin, pour finir.
R: Adición: en plus, aussi, de plus.
R: Ejemplo: par exemple, comme.
R: Consecuencia: alors, donc, c'est pour ça que.
T: Conectores A2 | Función | Conector
| ordenar | d'abord, ensuite, enfin
| añadir | en plus, de plus
| ejemplificar | par exemple
| concluir | donc, alors
E: D'abord, je lis le texte, ensuite je cherche les mots, enfin je fais un résumé. || Primero leo el texto, luego busco las palabras y por último hago un resumen.
E: L'appartement est grand ; en plus, il est près du métro. || El piso es grande; además, está cerca del metro.
X: ✗ "en plus de ça" repetido en cada frase: varía con "de plus", "aussi".
`),
    sec('B1', "Argumentar: d'un côté… de l'autre, en revanche, selon moi", 'Estructurar ventajas e inconvenientes y matizar la opinión.', `
R: D'un côté…, de l'autre… / D'une part…, d'autre part…
R: Contraste: en revanche, par contre (oral), alors que, tandis que.
R: Opinión: selon moi, à mon avis, il me semble que, je suis convaincu(e) que.
R: Causa y consecuencia: grâce à, à cause de, c'est pourquoi, par conséquent.
T: Argumentación B1 | Función | Fórmula
| pro y contra | D'un côté…, de l'autre…
| contraste | En revanche, …
| opinión | À mon avis, …
| consecuencia | C'est pourquoi…
E: D'un côté, le télétravail fait gagner du temps ; de l'autre, il isole. || Por un lado, el teletrabajo ahorra tiempo; por otro, aísla.
E: À mon avis, il faudrait développer les transports publics. || En mi opinión, habría que desarrollar el transporte público.
X: ✗ "En mon avis" → ✓ "À mon avis".
`),
    sec('B2', 'Conectores argumentativos estándar', 'Los conectores que se esperan en un texto B2: concesión, oposición, causa, consecuencia y conectores dobles.', `
R: Oposición/concesión: cependant, pourtant, toutefois, néanmoins, bien que + subj., même si + indic., malgré + nombre.
R: Causa: en effet (efectivamente, introduce explicación), car, étant donné que, du fait que.
R: Consecuencia: par conséquent, c'est pourquoi, ainsi, de ce fait.
R: Dobles: non seulement … mais aussi / encore, soit … soit, ni … ni (ne), tantôt … tantôt.
R: Conclusión: en somme, en définitive, bref, pour conclure.
T: Conectores B2 | Función | Conector | Ejemplo
| concesión | même si | Même si c'est cher, ça vaut la peine.
| oposición | pourtant | Il a étudié ; pourtant, il a échoué.
| explicación | en effet | Il faut agir. En effet, la situation est grave.
| consecuencia | par conséquent | Par conséquent, le projet est reporté.
| doble | non seulement … mais aussi | Non seulement il chante, mais aussi il compose.
E: Non seulement cette mesure est coûteuse, mais elle est aussi inefficace. || Esta medida no solo es costosa, sino también ineficaz.
E: Malgré la pluie, la manifestation a eu lieu. || A pesar de la lluvia, la manifestación se celebró.
X: ✗ "même si + subjuntivo" → ✓ "même si + indicativo" (bien que + subjuntivo).
X: ✗ "malgré que" (coloquial) → ✓ "bien que" o "malgré + nombre".
X: "en effet" no es "en efecto" de sorpresa: introduce una justificación.
`),
    sec('C1', 'Registro académico y giros enfáticos', 'Fórmulas del francés culto y académico para matizar, conceder y concluir.', `
R: Conectores cultos: néanmoins, quoi qu'il en soit (sea como sea), en outre (además), d'ailleurs, or (ahora bien, en razonamiento), dès lors (por consiguiente), certes … mais (es cierto que… pero).
R: Fórmulas: force est de constater que (hay que reconocer que), il n'en demeure pas moins que (no es menos cierto que), il va sans dire que (ni que decir tiene), à l'heure où (en un momento en que).
R: Énfasis: c'est … que / ce qui …, c'est …; si … c'est que (si … es porque): "Si je t'en parle, c'est que c'est important".
R: Nominalización: "parce que les prix augmentent" → "en raison de l'augmentation des prix".
T: Registro académico | Fórmula | Significado | Ejemplo
| force est de constater que | hay que reconocer que | Force est de constater que l'échec est total.
| il n'en demeure pas moins que | no es menos cierto que | Il n'en demeure pas moins que des progrès ont été faits.
| quoi qu'il en soit | sea como sea | Quoi qu'il en soit, la décision est prise.
| or | ahora bien | Tous les hommes sont mortels ; or Socrate est un homme.
| dès lors | por consiguiente | Dès lors, une réforme s'impose.
E: Certes, la mesure est impopulaire ; néanmoins, elle est nécessaire. || Es cierto que la medida es impopular; no obstante, es necesaria.
E: Si le projet a échoué, c'est qu'il manquait de financement. || Si el proyecto fracasó, fue porque le faltaba financiación.
X: ✗ "or" como "o" (= ou): "or" es conector de razonamiento.
X: ✗ "néanmoins que" → "néanmoins" es adverbio y no lleva que.
`),
    sec('C1', 'Glosario maestro de falsos amigos francés ↔ español', 'Palabras que se parecen al español y significan otra cosa. Repásalas antes de cada redacción.', `
R: Personas y cuerpo: embrasser (besar, no embarazar = être enceinte), constipé (estreñido, no resfriado = enrhumé), la carpette (alfombrilla), le larron (ladrón antiguo).
R: Casa y vida diaria: la carte (la carta del restaurante y la tarjeta), la lettre (la carta postal), la tasse (taza), le vase (jarrón; vaso = le verre), la salle (la sala), le bureau (despacho, escritorio), le parking (aparcamiento), la librairie (librería; biblioteca = la bibliothèque).
R: Verbos: attendre (esperar), rester (quedarse), quitter (dejar, salir de), assister à (asistir a; ayudar = aider), prétendre (afirmar), demander (pedir y preguntar), exprimer (expresar; exprimir = presser).
R: Abstractos: actuellement (actualmente, ✓) pero "actuel" ≠ "real"; éventuellement (eventualmente = quizás, llegado el caso); la compétence (competencia = capacidad; la concurrence = competencia empresarial); le crayon (lápiz, no crayón).
T: Falsos amigos | Francés | Significa | No significa (se dice…)
| embrasser | besar, abrazar | embarazar (être enceinte)
| constipé | estreñido | resfriado (enrhumé)
| le vase | el jarrón | el vaso (le verre)
| la librairie | la librería | la biblioteca (la bibliothèque)
| rester | quedarse | restar (soustraire)
| quitter | dejar, salir de | quitar (enlever)
| la carpette | la alfombrilla | la carpeta (la chemise, le dossier)
| la salade | la lechuga/ensalada | la salada (salé)
| le marron | la castaña / marrón | el marrón de "mal asunto"
| la nouvelle | la noticia, el relato | la novela (le roman)
E: Il a quitté son travail et il est resté chez lui. || Dejó su trabajo y se quedó en casa.
E: J'ai lu une nouvelle de Maupassant et un roman de Zola. || He leído un relato de Maupassant y una novela de Zola.
X: ✗ "Je suis constipé, j'ai de la fièvre" (para un resfriado) → ✓ "Je suis enrhumé".
X: ✗ "J'ai acheté une carpette pour mes documents" → ✓ "une chemise / un dossier".
X: ✗ "Elle est embarrassée" (= avergonzada, molesta) para "embarazada" → ✓ "Elle est enceinte".
`),
  ],
  decks: [
    deck('D1', 'Débattre et argumenter', vocab(`
le débat | les débats | el debate | Le débat a duré deux heures.
l'argument (m.) | les arguments | el argumento | C'est un argument convaincant.
l'avis (m.) | les avis | la opinión | À mon avis, c'est une erreur.
le point de vue | les points de vue | el punto de vista | Je comprends ton point de vue.
convaincre | je convaincs, convaincu | convencer | Il a réussi à me convaincre.
défendre | je défends | defender | Elle défend ses idées avec passion.
soutenir | je soutiens, soutenu | apoyar; sostener | Je soutiens ce projet.
s'opposer à | je m'oppose | oponerse a | Les habitants s'opposent au projet.
l'avantage (m.) | les avantages | la ventaja | Le principal avantage est le prix.
l'inconvénient (m.) | les inconvénients | el inconveniente | Le seul inconvénient, c'est le bruit.
l'enjeu (m.) | les enjeux | lo que está en juego, el reto | Les enjeux sont considérables.
la conséquence | les conséquences | la consecuencia | Cette décision aura des conséquences.
la cause | les causes | la causa | Quelles sont les causes du problème ?
souligner | je souligne | subrayar | Je voudrais souligner un point.
nuancer | je nuance | matizar | Il faut nuancer cette affirmation.
remettre en question | je remets en question | cuestionar | Il remet en question nos méthodes.
la société | les sociétés | la sociedad; la empresa | La société évolue rapidement.
l'environnement (m.) | — | el medio ambiente | Protéger l'environnement est une priorité.
le progrès | les progrès | el progreso | Les progrès techniques sont rapides.
néanmoins | — | no obstante | Néanmoins, il reste des problèmes.
en revanche | — | en cambio | En revanche, les prix ont baissé.
`),
    ),
  ],
  writings: [
    w('A1', 'Ce que j’aime et ce que je n’aime pas', '50-70', 'Écrivez un message à votre correspondant sur vos goûts : nourriture, sports, musique.', 'Nourriture; sports; musique; une question pour lui', 'J’aime / je n’aime pas + artículo; moi aussi / moi non plus; je pense que'),
    w('A2', 'Ville ou campagne ?', '90-110', 'Un ami hésite à quitter la ville pour la campagne. Donnez-lui votre opinion.', 'Avantages de la ville; avantages de la campagne; votre expérience; votre conseil', 'd’abord, ensuite, enfin; en plus; donc'),
    w('B1', 'Les réseaux sociaux', '140-170', 'Écrivez un article pour le journal de votre école : les réseaux sociaux, une bonne ou une mauvaise chose ?', 'Avantages; inconvénients; exemples; votre opinion', 'd’un côté… de l’autre; en revanche; à mon avis; c’est pourquoi'),
    w('B2', 'Essai : faut-il interdire les voitures en centre-ville ?', '200-240', 'Rédigez un essai argumenté sur l’interdiction des voitures dans les centres-villes.', 'Introduction; arguments pour; arguments contre; conclusion nuancée', 'cependant, pourtant, en effet, par conséquent; non seulement … mais aussi; même si / bien que'),
    w('C1', 'Dissertation', '250-300', 'Dissertation : « Le progrès technique rend-il l’homme plus libre ? » Rédigez une dissertation en trois parties (thèse, antithèse, synthèse).', 'Problématique; thèse; antithèse; synthèse et ouverture', 'Registro académico (force est de constater, il n’en demeure pas moins); certes … mais; nominalización; puesta de relieve'),
  ],
  exercises: `
fix | A1 | Je n'aime pas le thé. – Moi aussi. | Je n'aime pas le thé. – Moi non plus. | Tras negación: moi non plus. |
cloze | A2 | ___, je lis le texte ; ensuite, je fais les exercices. (primero) | D'abord | Ordenar: d'abord, ensuite, enfin. |
fix | B1 | En mon avis, c'est une bonne idée. | À mon avis, c'est une bonne idée. | À mon avis. |
cloze | B2 | Même si c'___ cher, ça vaut la peine. | est | même si + indicativo. |
fix | B2 | Malgré qu'il pleuve, on sort. | Bien qu'il pleuve, on sort. | bien que + subjuntivo (malgré que es coloquial). |
cloze | B2 | ___ cette mesure est coûteuse, mais elle est aussi inefficace. (no solo) | Non seulement | non seulement … mais aussi. |
choice | B2 | "Il a étudié ; ___, il a échoué." (sin embargo) | pourtant | Oposición: pourtant. | donc; pourtant; en effet; car
cloze | C1 | ___ est de constater que le projet a échoué. | Force | force est de constater que. |
choice | C1 | "Tous les hommes sont mortels ; ___ Socrate est un homme." | or | or = ahora bien (razonamiento). | ou; or; où; donc
fix | C1 | Elle est embarrassée de trois mois. | Elle est enceinte de trois mois. | Falso amigo: embarazada = enceinte. |
fix | C1 | Je suis constipé, j'ai le nez qui coule. | Je suis enrhumé, j'ai le nez qui coule. | Resfriado = enrhumé. |
choice | C1 | "la librairie" significa… | la librería | Biblioteca = la bibliothèque. | la biblioteca; la librería; el libro
fix | C1 | J'ai quitté mes lunettes pour dormir. | J'ai enlevé mes lunettes pour dormir. | quitar = enlever; quitter = dejar, salir de. |
choice | C1 | "une nouvelle" (literatura) significa… | un relato corto | Novela = un roman. | una novela; un relato corto; una noticia falsa
`,
})

export const FRENCH: Course = {
  language: 'fr',
  name: 'Francés',
  reference: 'Gramática de referencia temática A1 → C1 (progresión MCER tipo Édito / Grammaire progressive du français)',
  startLevel: 'A1',
  chapters: [CAP01, CAP02, CAP03, CAP04, CAP05, CAP06, CAP07, CAP08, CAP09, CAP10],
}
