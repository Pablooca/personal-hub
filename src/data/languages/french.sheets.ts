import { vocab, type SheetUnit } from '../../lib/languages.ts'

/**
 * Francés desde cero hasta B1 · progresión MCER.
 * Bloque A1: UA01–UA03 · Bloque A2: UA04–UA07 · Bloque B1: UA08–UA10.
 */
/** Fichas y mazos fuente; los capítulos los reparten (ver french.ts). */
export const FRENCH_SHEETS: SheetUnit[] = [
    // ---------------------------------------------------------------- UA01
    {
      code: 'UA01',
      title: 'Bonjour ! Prononciation et premiers pas',
      level: 'A1',
      goal: 'Pronunciar bien desde el principio y presentarse.',
      writing: {
        title: 'Je me présente',
        prompt: 'Écrivez un message de présentation pour un forum d’échange linguistique : votre nom, votre âge, votre nationalité, votre ville, votre profession, les langues que vous parlez et pourquoi vous apprenez le français.',
        words: [60, 80],
        points: ["Nom, âge et nationalité", "Ville et profession", "Langues parlées", "Pourquoi vous apprenez le français"],
        structures: ['Je m’appelle… / J’ai … ans', 'être + nationalidad (concordancia)', 'avoir', 'Je parle… / J’apprends le français parce que…'],
      },
      alternatives: [
        {
          title: "Ma famille",
          prompt: "Présentez votre famille à votre futur correspondant français : qui sont les membres, leur âge, leur profession et leur caractère.",
          words: [60, 80],
          points: ["Parents", "Frères et sœurs", "Autres membres ou animaux", "Une personne que vous admirez"],
          structures: ["être / avoir", "Posesivos (mon, ma, mes, leur)", "Profesiones sin artículo", "Adjetivos con concordancia (gentil/gentille)"],
        },
        {
          title: "Fiche d’inscription",
          prompt: "Vous vous inscrivez à un cours de cuisine à Lyon. Écrivez un court texte pour vous présenter au professeur et aux autres élèves.",
          words: [60, 80],
          points: ["Qui vous êtes", "Ce que vous faites dans la vie", "Votre niveau en cuisine", "Ce que vous voulez apprendre"],
          structures: ["Je m’appelle… / J’ai… ans", "Je suis + nacionalidad y profesión", "Je parle… / J’habite à…", "Formules: Bonjour à tous, À bientôt"],
        },
      ],
      topics: [
        {
          code: 'T01',
          title: 'Fonética básica: vocales, nasales, e muda y liaison',
          theme: 'Saluer et se présenter',
          grammar: {
            title: 'Sonidos del francés para hispanohablantes',
            intro: 'El francés se escribe con muchas letras que no se pronuncian. Aprender desde el principio las reglas básicas evita fosilizar errores.',
            rules: [
              'Las consonantes finales casi nunca se pronuncian (petit, grand, vous), salvo c, r, f, l ("CaReFuL"): avec, bonjour, neuf, sel.',
              'La e final sin acento no suena (une table → [yn tabl]); hace sonar la consonante anterior: petit [peti] / petite [petit].',
              'Vocales nasales: an/en [ɑ̃] (enfant), in/ain/ein [ɛ̃] (vin, pain), on [ɔ̃] (bonjour), un [œ̃] (un). No se pronuncia la n.',
              'u [y] se pronuncia con labios de "u" diciendo "i" (tu, rue); ou [u] es nuestra u (vous, rouge).',
              'Liaison: la consonante final se une a la vocal siguiente: vous‿êtes [vuzɛt], les‿amis [lezami]. Nunca tras "et".',
              'Grupos: oi [wa] (moi), eau/au [o] (beau), eu [ø] (deux), ch [ʃ] (chat), gn [ɲ] (montagne).',
            ],
            tables: [
              {
                title: 'Grafía → sonido',
                head: ['Grafía', 'Sonido', 'Ejemplo', 'Aproximación'],
                rows: [
                  ['ou', '[u]', 'vous, rouge', 'u española'],
                  ['u', '[y]', 'tu, salut', 'i con labios de u'],
                  ['oi', '[wa]', 'moi, toi', 'ua'],
                  ['au / eau', '[o]', 'au revoir, beau', 'o cerrada'],
                  ['é / -er / -ez', '[e]', 'café, parler, chez', 'e cerrada'],
                  ['è / ê / ai', '[ɛ]', 'mère, fête, mais', 'e abierta'],
                  ['an / en', '[ɑ̃]', 'France, enfant', 'a nasal'],
                  ['on', '[ɔ̃]', 'bonjour, nom', 'o nasal'],
                  ['in / ain', '[ɛ̃]', 'vin, demain', 'e nasal'],
                ],
              },
            ],
            examples: [
              ['Bonjour, je m’appelle Pablo. Enchanté !', 'Hola, me llamo Pablo. ¡Encantado!'],
              ['Salut ! Ça va ? – Ça va bien, merci. Et toi ?', '¡Hola! ¿Qué tal? – Bien, gracias. ¿Y tú?'],
              ['Vous êtes d’où ? – Je suis espagnol, de Valence.', '¿De dónde es usted? – Soy español, de Valencia.'],
              ['Au revoir et à bientôt !', '¡Adiós y hasta pronto!'],
            ],
            traps: [
              '✗ pronunciar la s de "vous" o la t de "salut" → son mudas.',
              'tu [ty] ≠ tout [tu]: si dices "u" española en "tu", entienden "tout".',
              'Usted = vous, también para hablar con varias personas. "Tu" solo con amigos, familia y jóvenes.',
              'La h nunca se pronuncia; con la "h aspirée" (le héros) no hay liaison ni apóstrofo.',
              'Falso amigo: "embrasser" = besar/abrazar (no "embarazar", que es "être enceinte"); "je suis constipé" = tengo estreñimiento, no "estoy resfriado" (j’ai un rhume).',
            ],
          },
          vocab: vocab(`
bonjour | — | buenos días, hola | Bonjour madame, comment allez-vous ?
salut | — | hola (informal) | Salut Marie, ça va ?
bonsoir | — | buenas tardes/noches | Bonsoir, une table pour deux, s’il vous plaît.
au revoir | — | adiós | Au revoir et bonne journée !
à bientôt | — | hasta pronto | Merci pour tout, à bientôt !
merci | merci beaucoup | gracias | Merci beaucoup pour votre aide.
s’il vous plaît | s’il te plaît (tú) | por favor | Un café, s’il vous plaît.
s’appeler | je m’appelle | llamarse | Je m’appelle Pablo.
le prénom | les prénoms | el nombre de pila | Quel est ton prénom ?
le nom | les noms | el apellido; el nombre | Mon nom de famille est García.
enchanté | enchantée (f.) | encantado | Enchanté, je suis Paul.
habiter | j’habite | vivir (residir) | J’habite à Madrid.
le pays | les pays | el país | L’Espagne est un beau pays.
la nationalité | les nationalités | la nacionalidad | Quelle est votre nationalité ?
espagnol | espagnole (f.) | español | Je suis espagnol, elle est espagnole.
la langue | les langues | la lengua, el idioma | Je parle trois langues.
parler | je parle | hablar | Tu parles français ?
l’âge (m.) | — | la edad | Quel âge as-tu ? – J’ai trente ans.
la profession | les professions | la profesión | Quelle est votre profession ?
l’ingénieur (m.) | l’ingénieure (f.) | el ingeniero / la ingeniera | Je suis ingénieur informatique.
d’accord | — | de acuerdo, vale | On se voit demain ? – D’accord !
`),
        },
        {
          code: 'T02',
          title: 'Pronombres sujeto, être y avoir',
          theme: 'La famille',
          grammar: {
            title: 'Los dos verbos básicos: être (ser/estar) y avoir (tener)',
            intro: 'En francés el pronombre sujeto es OBLIGATORIO (no se puede decir solo "suis espagnol"). être y avoir son irregulares y sirven además de auxiliares del passé composé.',
            rules: [
              'Pronombres: je, tu, il/elle/on, nous, vous, ils/elles. "on" (= nosotros en la lengua hablada) va con verbo en 3.ª persona singular.',
              'je → j’ delante de vocal o h muda: j’ai, j’habite.',
              'être expresa identidad, origen, profesión y estado: Je suis étudiant. Il est fatigué.',
              'avoir expresa posesión, edad y sensaciones: J’ai un frère. J’ai 30 ans. J’ai faim / soif / froid.',
              'Las profesiones van sin artículo tras être: "Elle est médecin" (no "une médecin").',
              'ils = grupo masculino o mixto; elles = solo femenino.',
              'Posesivos (concuerdan con lo poseído): mon/ma/mes, ton/ta/tes, son/sa/ses, notre/nos, votre/vos, leur/leurs. Ante femenino con vocal: mon amie.',
            ],
            tables: [
              {
                title: 'Conjugación en presente',
                head: ['Pronombre', 'être', 'avoir'],
                rows: [
                  ['je / j’', 'suis', 'ai'],
                  ['tu', 'es', 'as'],
                  ['il / elle / on', 'est', 'a'],
                  ['nous', 'sommes', 'avons'],
                  ['vous', 'êtes', 'avez'],
                  ['ils / elles', 'sont', 'ont'],
                ],
              },
              {
                title: 'Adjetivos posesivos',
                head: ['Poseedor', 'Masculino', 'Femenino', 'Plural'],
                rows: [
                  ['je', 'mon frère', 'ma sœur', 'mes parents'],
                  ['tu', 'ton frère', 'ta sœur', 'tes parents'],
                  ['il / elle', 'son frère', 'sa sœur', 'ses parents'],
                  ['nous', 'notre frère', 'notre sœur', 'nos parents'],
                  ['vous', 'votre frère', 'votre sœur', 'vos parents'],
                  ['ils / elles', 'leur frère', 'leur sœur', 'leurs parents'],
                ],
              },
            ],
            examples: [
              ['J’ai deux sœurs et un frère.', 'Tengo dos hermanas y un hermano.'],
              ['Mon père est professeur et ma mère est avocate.', 'Mi padre es profesor y mi madre es abogada.'],
              ['Nous avons un chat, il s’appelle Léo.', 'Tenemos un gato, se llama Leo.'],
              ['On est en retard ! – Oui, j’ai faim aussi.', '¡Llegamos tarde! – Sí, y además tengo hambre.'],
            ],
            traps: [
              '✗ "Je suis 30 ans" → ✓ "J’ai 30 ans": la edad va con avoir.',
              '✗ "Je suis faim" → ✓ "J’ai faim" (también soif, froid, chaud, peur, sommeil).',
              '✗ "Il est un médecin" → ✓ "Il est médecin" o "C’est un médecin".',
              'ils sont [ilsɔ̃] (son) ≠ ils ont [ilzɔ̃] (tienen): la liaison marca la diferencia.',
              '✗ "sa" = "su de ella": "son père" es el padre de él O de ella; concuerda con père.',
              'Falso amigo: "les parents" son los padres (y también los parientes en general); "la parentèle" es raro. "Le mari" es marido, no "marica".',
            ],
          },
          vocab: vocab(`
la famille | les familles | la familia | J’ai une grande famille.
le père | les pères | el padre | Mon père s’appelle Jean.
la mère | les mères | la madre | Ma mère est infirmière.
les parents (m.) | — | los padres; los parientes | Mes parents habitent à Lyon.
le frère | les frères | el hermano | J’ai un frère plus âgé.
la sœur | les sœurs | la hermana | Ma sœur a vingt ans.
le fils | les fils | el hijo | Leur fils est très sympa.
la fille | les filles | la hija; la chica | Ils ont une fille de cinq ans.
l’enfant (m./f.) | les enfants | el niño, el hijo | Vous avez des enfants ?
le grand-père | les grands-pères | el abuelo | Mon grand-père a quatre-vingts ans.
la grand-mère | les grands-mères | la abuela | Ma grand-mère cuisine très bien.
l’oncle (m.) | les oncles | el tío | Mon oncle habite en Belgique.
la tante | les tantes | la tía | Ma tante est très drôle.
le cousin | la cousine | el primo / la prima | Mes cousins viennent ce week-end.
le mari | les maris | el marido | Son mari est italien.
la femme | les femmes | la mujer; la esposa | Sa femme travaille à Paris.
marié | mariée (f.) | casado | Il est marié depuis deux ans.
célibataire | — | soltero | Je suis célibataire.
le chien | les chiens | el perro | Nous avons un chien.
le chat | les chats | el gato | Le chat dort sur le canapé.
gentil | gentille (f.) | amable | Ta sœur est très gentille.
`),
        },
      ],
    },

    // ---------------------------------------------------------------- UA02
    {
      code: 'UA02',
      title: 'Les articles et les questions',
      level: 'A1',
      goal: 'Usar bien los artículos (incluido el partitivo), negar y hacer preguntas.',
      writing: {
        title: 'Au café avec un ami',
        prompt: 'Écrivez un petit dialogue entre vous et un ami au café : vous commandez à boire et à manger, vous posez des questions sur sa semaine et vous répondez à ses questions. Utilisez au moins trois formes négatives et trois types de questions.',
        words: [70, 100],
        points: ["Les commandes au serveur", "Les questions sur la semaine de l’ami", "Les réponses négatives", "L’addition"],
        structures: ['Artículos definidos, indefinidos y partitivos', 'ne … pas / pas de', 'Est-ce que…? / Qu’est-ce que…?', 'Il y a… / Il n’y a pas de…'],
      },
      alternatives: [
        {
          title: "Mon quartier",
          prompt: "Décrivez votre quartier à un ami qui va venir habiter près de chez vous : ce qu’il y a, ce qu’il n’y a pas et où se trouvent les choses importantes.",
          words: [70, 100],
          points: ["Commerces", "Transports", "Lieux de loisirs", "Ce qui manque"],
          structures: ["Il y a / Il n’y a pas de", "Preposiciones de lugar (près de, en face de)", "Demostrativos (ce, cet, cette, ces)", "ne … jamais / ne … rien"],
        },
        {
          title: "La liste de courses",
          prompt: "Vous organisez un dîner. Écrivez un message à votre colocataire avec la liste de courses et des questions sur ce qu’il aime et n’aime pas.",
          words: [70, 90],
          points: ["Le menu", "Les quantités", "Les goûts du colocataire", "Qui paie et où acheter"],
          structures: ["Partitivos (du, de la, des)", "Cantidades + de (un kilo de, beaucoup de)", "Est-ce que… / Qu’est-ce que…", "aimer / préférer + artículo definido"],
        },
      ],
      topics: [
        {
          code: 'T01',
          title: 'Artículos definidos, indefinidos y partitivos',
          theme: 'Manger et boire',
          grammar: {
            title: 'le / la / les, un / une / des y du / de la / des',
            intro: 'En francés casi nunca se omite el artículo. Además existe el partitivo para cantidades indeterminadas de cosas que no se cuentan (pan, agua, queso).',
            rules: [
              'Definidos: le (m.), la (f.), l’ (ante vocal/h muda), les (pl.). Se usan también con gustos: "J’aime le café".',
              'Indefinidos: un (m.), une (f.), des (pl., obligatorio: "J’ai des amis").',
              'Partitivos: du (m.), de la (f.), de l’ (vocal), des: "Je bois du café", "Je mange de la salade".',
              'Contracciones: à + le = au, à + les = aux; de + le = du, de + les = des.',
              'El plural suele añadir -s mudo; lo que se oye es el artículo: le livre / les livres.',
              'Género: no coincide siempre con el español (le lait, la mer, le sel, la dent).',
              'Demostrativos: ce (m.), cet (m. ante vocal: cet hôtel), cette (f.), ces (pl.). Para precisar: ce pain-ci / ce pain-là.',
            ],
            tables: [
              {
                title: 'Artículos',
                head: ['', 'Masculino', 'Femenino', 'Ante vocal', 'Plural'],
                rows: [
                  ['Definido', 'le pain', 'la pomme', 'l’eau', 'les fruits'],
                  ['Indefinido', 'un croissant', 'une baguette', 'un ami / une amie', 'des œufs'],
                  ['Partitivo', 'du fromage', 'de la viande', 'de l’huile', 'des pâtes'],
                ],
              },
            ],
            examples: [
              ['Le matin, je prends du pain avec du beurre et de la confiture.', 'Por la mañana tomo pan con mantequilla y mermelada.'],
              ['J’adore le chocolat, mais je n’aime pas le café.', 'Me encanta el chocolate, pero no me gusta el café.'],
              ['Il y a des pommes dans le frigo.', 'Hay manzanas en la nevera.'],
              ['Je voudrais une bouteille d’eau, s’il vous plaît.', 'Querría una botella de agua, por favor.'],
            ],
            traps: [
              '✗ "Je mange pain" → ✓ "Je mange du pain": no se omite el artículo.',
              '✗ "J’aime du café" → ✓ "J’aime le café": con verbos de gusto (aimer, adorer, détester, préférer) va el definido.',
              'Tras cantidades se usa solo "de": beaucoup de sucre, un kilo de tomates, une tasse de thé.',
              '✗ "à le cinéma" → ✓ "au cinéma"; "de le marché" → "du marché".',
              '✗ "ce ami" → ✓ "cet ami"; ✗ "cet femme" → ✓ "cette femme".',
              'Falsos amigos: "la carte" = la carta del restaurante, pero "le menu" = el menú del día; "la tasse" es la taza (no la tasa); "le gâteau" es la tarta, no el gato (le chat).',
            ],
          },
          vocab: vocab(`
le pain | les pains | el pan | Je vais acheter du pain.
la baguette | les baguettes | la barra de pan | Une baguette, s’il vous plaît.
le fromage | les fromages | el queso | La France a des centaines de fromages.
la viande | les viandes | la carne | Je ne mange pas de viande.
le poisson | les poissons | el pescado; el pez | Le vendredi, on mange du poisson.
le légume | les légumes | la verdura | Les enfants n’aiment pas les légumes.
le fruit | les fruits | la fruta | Je mange des fruits tous les jours.
la pomme | les pommes | la manzana | Cette pomme est délicieuse.
l’eau (f.) | les eaux | el agua | Une carafe d’eau, s’il vous plaît.
le vin | les vins | el vino | Tu préfères le vin rouge ou le vin blanc ?
la bière | les bières | la cerveza | Deux bières pression, s’il vous plaît.
le lait | les laits | la leche | Je prends mon café avec du lait.
le sucre | les sucres | el azúcar | Tu veux du sucre ?
le beurre | — | la mantequilla | Il y a du beurre dans le frigo.
l’œuf (m.) | les œufs | el huevo | J’achète une douzaine d’œufs.
le petit-déjeuner | les petits-déjeuners | el desayuno | Le petit-déjeuner est servi à huit heures.
le déjeuner | les déjeuners | la comida (mediodía) | On se retrouve pour le déjeuner ?
le dîner | les dîners | la cena | Le dîner est prêt !
l’addition (f.) | les additions | la cuenta (restaurante) | L’addition, s’il vous plaît.
avoir faim | j’ai faim | tener hambre | J’ai très faim, on mange ?
délicieux | délicieuse (f.) | delicioso | Ce gâteau est délicieux !
`),
        },
        {
          code: 'T02',
          title: 'Negación, il y a y preguntas',
          theme: 'La ville',
          grammar: {
            title: 'ne … pas, il y a y los tres registros de la pregunta',
            intro: 'La negación rodea al verbo conjugado. Para preguntar, el francés tiene tres registros: entonación (oral familiar), est-ce que (estándar) e inversión (formal/escrito).',
            rules: [
              'ne + verbo + pas: "Je ne parle pas allemand." ne → n’ ante vocal: "Je n’habite pas ici."',
              'Tras negación, un/une/des y du/de la se convierten en de/d’: "J’ai un vélo" → "Je n’ai pas de vélo".',
              'Excepción: con être se mantiene el artículo: "Ce n’est pas un problème".',
              'il y a = hay (invariable): "Il y a un musée", "Il y a des parcs". Negativo: "Il n’y a pas de métro".',
              'Preguntas sí/no: "Tu viens ?" / "Est-ce que tu viens ?" / "Viens-tu ?"',
              'Interrogativos: où (dónde), quand (cuándo), comment (cómo), pourquoi (por qué), combien (cuánto), qui (quién), qu’est-ce que (qué).',
              'Otras negaciones: ne … jamais (nunca), ne … rien (nada), ne … plus (ya no), ne … personne (nadie): "Je ne mange rien", "Il n’y a personne".',
              'Ciudades con à ("à Lyon"); países femeninos o con vocal con en ("en France", "en Iran"); masculinos con au ("au Portugal"); plurales con aux ("aux États-Unis").',
            ],
            tables: [
              {
                title: 'Tres maneras de preguntar',
                head: ['Registro', 'Sí / no', 'Con interrogativo'],
                rows: [
                  ['Familiar (entonación)', 'Tu habites ici ?', 'Tu habites où ?'],
                  ['Estándar (est-ce que)', 'Est-ce que tu habites ici ?', 'Où est-ce que tu habites ?'],
                  ['Formal (inversión)', 'Habites-tu ici ?', 'Où habites-tu ?'],
                ],
              },
              {
                title: 'La negación',
                head: ['Negación', 'Significado', 'Ejemplo'],
                rows: [
                  ['ne … pas', 'no', 'Je ne travaille pas le lundi.'],
                  ['ne … jamais', 'nunca', 'Je ne prends jamais le taxi.'],
                  ['ne … rien', 'nada', 'Il ne fait rien le dimanche.'],
                  ['ne … plus', 'ya no', 'Elle n’habite plus ici.'],
                  ['ne … personne', 'nadie', 'Je ne connais personne dans ce quartier.'],
                ],
              },
            ],
            examples: [
              ['Excusez-moi, où est la gare ? – C’est tout droit, à gauche.', 'Perdone, ¿dónde está la estación? – Todo recto, a la izquierda.'],
              ['Est-ce qu’il y a une pharmacie près d’ici ?', '¿Hay una farmacia cerca de aquí?'],
              ['Dans mon quartier, il n’y a pas de cinéma.', 'En mi barrio no hay cine.'],
              ['Qu’est-ce que tu fais ce soir ?', '¿Qué haces esta noche?'],
            ],
            traps: [
              '✗ "Je ne ai pas" → ✓ "Je n’ai pas". ✗ "Je ne suis espagnol" → ✓ "Je ne suis pas espagnol": no olvides pas.',
              '✗ "Je n’ai pas un vélo" → ✓ "Je n’ai pas de vélo".',
              'En la lengua hablada desaparece el ne ("Je sais pas"); escribe siempre ne … pas.',
              'Inversión con il/elle y verbo acabado en vocal: se añade -t-: "A-t-il un frère ?", "Où va-t-elle ?".',
              '✗ "Je ne vois nada / Je ne vois pas rien" → ✓ "Je ne vois rien": rien sustituye a pas.',
              'Falsos amigos: "la librairie" = la librería, pero "la bibliothèque" = la biblioteca; "la place" también es el sitio; "le parking" es el aparcamiento.',
            ],
          },
          vocab: vocab(`
la ville | les villes | la ciudad | Lyon est une ville magnifique.
le quartier | les quartiers | el barrio | J’habite dans un quartier calme.
la rue | les rues | la calle | Ma rue est très animée.
la place | les places | la plaza; el sitio | On se retrouve sur la place du marché.
la gare | les gares | la estación de tren | La gare est à dix minutes à pied.
le métro | les métros | el metro | Je prends le métro pour aller au travail.
l’arrêt de bus (m.) | les arrêts de bus | la parada de autobús | L’arrêt de bus est devant la banque.
la boulangerie | les boulangeries | la panadería | La boulangerie ouvre à sept heures.
la pharmacie | les pharmacies | la farmacia | Il y a une pharmacie au coin de la rue.
le supermarché | les supermarchés | el supermercado | Le supermarché est fermé le dimanche.
la mairie | les mairies | el ayuntamiento | La mairie se trouve sur la grande place.
le musée | les musées | el museo | Le musée est gratuit le premier dimanche du mois.
l’hôpital (m.) | les hôpitaux | el hospital | L’hôpital est en face du parc.
à droite | — | a la derecha | Tournez à droite après le pont.
à gauche | — | a la izquierda | La poste est à gauche.
tout droit | — | todo recto | Continuez tout droit.
près de | — | cerca de | J’habite près de la mer.
loin de | — | lejos de | Le stade est loin du centre.
en face de | — | enfrente de | La banque est en face de l’église.
à côté de | — | al lado de | Le café est à côté du cinéma.
le pont | les ponts | el puente | Il y a beaucoup de ponts à Paris.
`),
        },
      ],
    },

    // ---------------------------------------------------------------- UA03
    {
      code: 'UA03',
      title: 'Le présent: verbes réguliers et irréguliers',
      level: 'A1',
      goal: 'Conjugar el presente de los verbos regulares y de los irregulares más frecuentes.',
      writing: {
        title: 'Ma semaine type',
        prompt: 'Décrivez votre semaine type dans un e-mail à un correspondant français : ce que vous faites le matin, l’après-midi et le soir, vos loisirs et ce que vous faites le week-end. Utilisez au moins huit verbes différents, dont quatre irréguliers.',
        words: [80, 110],
        points: ["Le matin", "L’après-midi et le travail", "Le soir et les loisirs", "Le week-end"],
        structures: ['Verbos en -er', 'Verbos en -ir (finir) y verbos pronominales', 'aller, faire, venir, prendre, pouvoir, vouloir', 'Frecuencia: toujours, souvent, parfois, ne … jamais'],
      },
      alternatives: [
        {
          title: "Invitation",
          prompt: "Invitez un ami à faire une activité avec vous ce week-end. Proposez deux options et demandez-lui ce qu’il peut et veut faire.",
          words: [70, 100],
          points: ["Les deux propositions", "Lieu et heure", "Ce qu’il faut apporter", "Demande de réponse"],
          structures: ["aller / faire / venir", "pouvoir / vouloir + infinitivo", "jouer à / jouer de", "La hora"],
        },
        {
          title: "Une journée de travail",
          prompt: "Un magazine demande à ses lecteurs de décrire leur journée de travail ou d’études. Écrivez votre témoignage.",
          words: [80, 110],
          points: ["L’horaire", "Les tâches", "Les collègues ou camarades", "Ce que vous aimez et n’aimez pas"],
          structures: ["Verbos en -er, -ir y -re", "Verbos pronominales", "d’abord, ensuite, après, enfin", "Frecuencia: toujours, souvent, ne … jamais"],
        },
      ],
      topics: [
        {
          code: 'T01',
          title: 'Verbos en -er, en -ir y pronominales',
          theme: 'La routine quotidienne',
          grammar: {
            title: 'Presente de los verbos regulares',
            intro: 'El 90 % de los verbos franceses acaban en -er y siguen el mismo modelo. Muchas terminaciones se escriben distinto pero suenan igual.',
            rules: [
              'Verbos en -er: raíz + -e, -es, -e, -ons, -ez, -ent. Las formas je, tu, il, ils suenan igual: [paʁl].',
              '-ent de la 3.ª persona plural NO se pronuncia: ils parlent [ilpaʁl].',
              'Cambios ortográficos: manger → nous mangeons; commencer → nous commençons; acheter → j’achète; appeler → j’appelle.',
              'Verbos en -ir tipo finir: -is, -is, -it, -issons, -issez, -issent (choisir, réussir, grandir).',
              'Verbos en -re tipo vendre/attendre: -s, -s, — (sin terminación), -ons, -ez, -ent: j’attends, il attend, nous attendons.',
              'La hora: "Il est huit heures et quart / et demie / moins le quart"; formal en 24 h: "à 20 h 15". "Midi" y "minuit" sin "heures".',
              'Pronominales: pronombre reflexivo delante del verbo: je me lève, tu te couches, il se douche, nous nous habillons, vous vous reposez, ils se réveillent.',
            ],
            tables: [
              {
                title: 'Modelos',
                head: ['Pronombre', 'parler', 'finir', 'se lever'],
                rows: [
                  ['je', 'parle', 'finis', 'me lève'],
                  ['tu', 'parles', 'finis', 'te lèves'],
                  ['il / elle / on', 'parle', 'finit', 'se lève'],
                  ['nous', 'parlons', 'finissons', 'nous levons'],
                  ['vous', 'parlez', 'finissez', 'vous levez'],
                  ['ils / elles', 'parlent', 'finissent', 'se lèvent'],
                ],
              },
              {
                title: 'Verbos en -re y la hora',
                head: ['attendre', 'Forma', 'Hora', 'Se dice'],
                rows: [
                  ['j’', 'attends', '8:15', 'huit heures et quart'],
                  ['tu', 'attends', '8:30', 'huit heures et demie'],
                  ['il / elle', 'attend', '8:45', 'neuf heures moins le quart'],
                  ['nous', 'attendons', '12:00', 'midi'],
                  ['vous', 'attendez', '20:10', 'vingt heures dix'],
                  ['ils / elles', 'attendent', '0:00', 'minuit'],
                ],
              },
            ],
            examples: [
              ['Je me lève à sept heures et je prends une douche.', 'Me levanto a las siete y me ducho.'],
              ['Nous commençons le travail à neuf heures.', 'Empezamos a trabajar a las nueve.'],
              ['Le soir, je finis souvent tard.', 'Por la tarde-noche a menudo termino tarde.'],
              ['Ils se couchent vers minuit.', 'Se acuestan hacia medianoche.'],
            ],
            traps: [
              '✗ pronunciar la -ent: "ils parlent" suena igual que "il parle".',
              '✗ "Je lève à sept heures" → ✓ "Je me lève": el reflexivo es obligatorio.',
              '✗ "nous mangons" → ✓ "nous mangeons" (la e mantiene el sonido suave).',
              'Frecuencia: "ne … jamais" es negativo y rodea al verbo: "Je ne me lève jamais avant sept heures".',
              'Falsos amigos: "attendre" = esperar (no atender: "s’occuper de"); "rester" = quedarse (no restar: "soustraire"); "quitter" = dejar, salir de (no quitar: "enlever").',
            ],
          },
          vocab: vocab(`
se réveiller | je me réveille | despertarse | Je me réveille à six heures et demie.
se lever | je me lève | levantarse | Le dimanche, je me lève tard.
se doucher | je me douche | ducharse | Je me douche le matin.
s’habiller | je m’habille | vestirse | Elle s’habille rapidement.
prendre le petit-déjeuner | je prends | desayunar | On prend le petit-déjeuner ensemble.
travailler | je travaille | trabajar | Je travaille dans une entreprise informatique.
commencer | nous commençons | empezar | Le cours commence à dix heures.
finir | je finis | terminar | Je finis le travail à dix-huit heures.
déjeuner | je déjeune | comer (al mediodía) | Je déjeune à la cantine.
rentrer | je rentre | volver (a casa) | Je rentre chez moi vers sept heures.
faire les courses | je fais les courses | hacer la compra | Je fais les courses le samedi.
cuisiner | je cuisine | cocinar | Mon mari cuisine très bien.
regarder | je regarde | mirar, ver | Le soir, je regarde une série.
se reposer | je me repose | descansar | Le week-end, je me repose.
se coucher | je me couche | acostarse | Je me couche vers onze heures.
toujours | — | siempre | Je prends toujours le bus.
souvent | — | a menudo | Nous allons souvent au cinéma.
parfois | — | a veces | Parfois, je travaille de la maison.
ne … jamais | — | nunca | Je ne bois jamais de café le soir.
d’abord | — | primero | D’abord, je prends une douche.
ensuite | — | luego, después | Ensuite, je prends le petit-déjeuner.
`),
        },
        {
          code: 'T02',
          title: 'Verbos irregulares imprescindibles',
          theme: 'Les loisirs',
          grammar: {
            title: 'aller, faire, venir, prendre, pouvoir, vouloir, devoir',
            intro: 'Los verbos más usados son irregulares. Merece la pena memorizarlos de golpe: con ellos se construye el futuro próximo (aller), el pasado reciente (venir de) y casi todas las peticiones (pouvoir, vouloir).',
            rules: [
              'aller + à (lugar): je vais au cinéma, à la plage, aux États-Unis.',
              'faire + du/de la/des (deportes y actividades): je fais du sport, de la natation, du piano.',
              'jouer à (juegos y deportes) / jouer de (instrumentos): je joue au tennis, je joue de la guitare.',
              'pouvoir, vouloir y devoir + infinitivo: "Tu peux venir ?", "Je veux partir", "Je dois travailler".',
              'Cortesía: "je voudrais" (querría) en vez de "je veux".',
            ],
            tables: [
              {
                title: 'Irregulares en presente',
                head: ['', 'aller', 'faire', 'venir', 'prendre', 'pouvoir', 'vouloir'],
                rows: [
                  ['je', 'vais', 'fais', 'viens', 'prends', 'peux', 'veux'],
                  ['tu', 'vas', 'fais', 'viens', 'prends', 'peux', 'veux'],
                  ['il/elle/on', 'va', 'fait', 'vient', 'prend', 'peut', 'veut'],
                  ['nous', 'allons', 'faisons', 'venons', 'prenons', 'pouvons', 'voulons'],
                  ['vous', 'allez', 'faites', 'venez', 'prenez', 'pouvez', 'voulez'],
                  ['ils/elles', 'vont', 'font', 'viennent', 'prennent', 'peuvent', 'veulent'],
                ],
              },
            ],
            examples: [
              ['Le samedi, je fais du vélo et le dimanche je vais à la piscine.', 'Los sábados monto en bici y los domingos voy a la piscina.'],
              ['Tu veux venir au concert avec nous ?', '¿Quieres venir al concierto con nosotros?'],
              ['Je ne peux pas sortir ce soir, je dois étudier.', 'No puedo salir esta noche, tengo que estudiar.'],
              ['Mon frère joue de la guitare dans un groupe.', 'Mi hermano toca la guitarra en un grupo.'],
            ],
            traps: [
              '✗ "vous faisez" → ✓ "vous faites" (y "vous êtes", "vous dites").',
              '✗ "Je joue la guitare" → ✓ "Je joue de la guitare"; deportes con à: "au foot".',
              '✗ "Je vais à le cinéma" → ✓ "au cinéma".',
              'ils viennent / ils prennent: doble n y se pronuncia [vjɛn], [pʁɛn].',
              'Falsos amigos: "sortir" = salir (no "surtir"); "le compte" = la cuenta bancaria, pero "le conte" = el cuento; "la partie" = la partida/parte y "le parti" = el partido político.',
            ],
          },
          vocab: vocab(`
les loisirs (m.) | — | el ocio, las aficiones | Quels sont tes loisirs ?
sortir | je sors | salir | On sort ce soir ?
le cinéma | les cinémas | el cine | On va au cinéma samedi ?
le concert | les concerts | el concierto | Le concert commence à vingt heures.
la plage | les plages | la playa | En été, je vais souvent à la plage.
la piscine | les piscines | la piscina | Je vais à la piscine deux fois par semaine.
le sport | les sports | el deporte | Tu fais du sport ?
la course à pied | — | el running | Je fais de la course à pied le matin.
la randonnée | les randonnées | la ruta de senderismo | Le dimanche, nous faisons une randonnée.
le vélo | les vélos | la bicicleta | Je vais au travail à vélo.
jouer | je joue | jugar; tocar (instrumento) | Il joue au tennis le mardi.
lire | je lis | leer | J’aime lire des romans policiers.
le livre | les livres | el libro | Ce livre est passionnant.
la musique | les musiques | la música | J’écoute de la musique en travaillant.
la chanson | les chansons | la canción | C’est ma chanson préférée.
le jeu vidéo | les jeux vidéo | el videojuego | Mon fils adore les jeux vidéo.
le week-end | les week-ends | el fin de semana | Qu’est-ce que tu fais ce week-end ?
inviter | j’invite | invitar | Je t’invite au restaurant.
avoir envie de | j’ai envie de | tener ganas de | J’ai envie de voir un film.
préféré | préférée (f.) | preferido | Quel est ton sport préféré ?
ensemble | — | juntos | On fait du sport ensemble ?
`),
        },
      ],
    },

    // ---------------------------------------------------------------- UA04
    {
      code: 'UA04',
      title: 'Le passé composé',
      level: 'A2',
      goal: 'Contar lo que hiciste: elegir avoir o être y hacer la concordancia del participio.',
      writing: {
        title: 'Mon dernier voyage',
        prompt: 'Racontez à un ami français votre dernier voyage dans un e-mail : où vous êtes allé, comment vous êtes parti, ce que vous avez visité, ce que vous avez acheté et ce qui s’est mal passé.',
        words: [100, 130],
        points: ['Destination et date', 'Transport et arrivée', 'Visites et achats', 'Un problème ou une surprise'],
        structures: ['Passé composé con avoir', 'Passé composé con être (aller, partir, arriver, rester…)', 'Concordancia del participio con être', 'Negación: je n’ai pas…, je ne suis jamais…'],
      },
      alternatives: [
        {
          title: 'Une journée de soldes',
          prompt: 'Vous avez passé une journée entière dans les magasins pendant les soldes. Racontez sur votre blog ce que vous avez essayé, acheté et rendu.',
          words: [90, 120],
          points: ['Avec qui et où', 'Les vêtements essayés', 'Ce que vous avez payé', 'Votre bilan'],
          structures: ['Passé composé con avoir', 'Participios irregulares (pris, mis, fait, vu)', 'Posesivos y demostrativos', 'Negación ne … rien / ne … pas'],
        },
        {
          title: 'Un week-end raté',
          prompt: 'Écrivez à une amie : votre week-end à la montagne ne s’est pas passé comme prévu. Expliquez tout ce qui est arrivé.',
          words: [90, 120],
          points: ['Le plan initial', 'Les problèmes (train, hôtel, météo)', 'Ce que vous avez fait finalement', 'Ce que vous allez faire la prochaine fois'],
          structures: ['Passé composé con être y concordancia', 'Verbos pronominales en pasado (je me suis levé)', 'Marcadores: d’abord, ensuite, finalement', 'Negación en passé composé'],
        },
      ],
      topics: [
        {
          code: 'T01',
          title: 'Passé composé con avoir',
          theme: 'Les vêtements et les achats',
          grammar: {
            title: 'Passé composé con avoir',
            intro: 'Es el pasado de las acciones terminadas (equivale al pretérito perfecto y al indefinido español). Se forma con avoir o être en presente + participio pasado. La gran mayoría de verbos usa avoir.',
            rules: [
              'Estructura: sujeto + avoir (presente) + participio: "J’ai acheté une veste."',
              'Participios regulares: -er → -é (acheté), -ir → -i (fini), -re → -u (vendu, attendu).',
              'Irregulares frecuentes: être → été, avoir → eu, faire → fait, prendre → pris, mettre → mis, voir → vu, lire → lu, boire → bu, pouvoir → pu, vouloir → voulu, devoir → dû, écrire → écrit, dire → dit, ouvrir → ouvert.',
              'Negación alrededor del auxiliar: "Je n’ai pas trouvé ma taille." / "Je n’ai rien acheté."',
              'Los adverbios cortos van entre auxiliar y participio: "J’ai déjà payé", "J’ai bien dormi", "Il a beaucoup acheté".',
              'Con avoir el participio no concuerda con el sujeto ("Elle a acheté"). Solo concuerda con un objeto directo colocado ANTES (nivel B1): "La robe ? Je l’ai achetée."',
            ],
            tables: [
              {
                title: 'Conjugación con avoir',
                head: ['Pronombre', 'acheter', 'prendre', 'faire'],
                rows: [
                  ['j’', 'ai acheté', 'ai pris', 'ai fait'],
                  ['tu', 'as acheté', 'as pris', 'as fait'],
                  ['il / elle / on', 'a acheté', 'a pris', 'a fait'],
                  ['nous', 'avons acheté', 'avons pris', 'avons fait'],
                  ['vous', 'avez acheté', 'avez pris', 'avez fait'],
                  ['ils / elles', 'ont acheté', 'ont pris', 'ont fait'],
                ],
              },
            ],
            examples: [
              ['Samedi, j’ai fait les soldes et j’ai acheté deux pulls.', 'El sábado fui de rebajas y me compré dos jerséis.'],
              ['Tu as essayé la veste bleue ? – Oui, mais je ne l’ai pas prise.', '¿Te probaste la chaqueta azul? – Sí, pero no me la llevé.'],
              ['Nous avons payé par carte.', 'Pagamos con tarjeta.'],
              ['Elle n’a rien trouvé à sa taille.', 'No encontró nada de su talla.'],
            ],
            traps: [
              '✗ "J’ai mettu" → ✓ "J’ai mis"; ✗ "J’ai prendu" → ✓ "J’ai pris"; ✗ "J’ai faisé" → ✓ "J’ai fait".',
              '✗ "Je n’ai acheté pas" → ✓ "Je n’ai pas acheté": la negación rodea al auxiliar.',
              'El passé composé traduce tanto "he comprado" como "compré": no busques un tiempo distinto para el indefinido.',
              'Falsos amigos: "la robe" es el vestido (no la bata: "le peignoir"); "le slip" es el calzoncillo; "les soldes" son las rebajas (no el sueldo: "le salaire").',
            ],
          },
          vocab: vocab(`
les vêtements (m.) | — | la ropa | J’achète des vêtements en ligne.
le pantalon | les pantalons | el pantalón | Ce pantalon est trop long.
la chemise | les chemises | la camisa | Il porte une chemise blanche.
le pull | les pulls | el jersey | Mets ton pull, il fait froid !
la veste | les vestes | la chaqueta | J’ai une veste en cuir.
le manteau | les manteaux | el abrigo | En hiver, je porte un manteau chaud.
la robe | les robes | el vestido | Elle a une jolie robe rouge.
la jupe | les jupes | la falda | Cette jupe est un peu courte.
les chaussures (f.) | — | los zapatos | Mes chaussures sont neuves.
la taille | les tailles | la talla | Vous faites quelle taille ?
la pointure | les pointures | el número (de zapato) | Je fais du 42 de pointure.
essayer | j’essaie | probarse | Je peux essayer cette veste ?
porter | je porte | llevar puesto | Aujourd’hui, je porte un jean.
coûter | ça coûte | costar | Ça coûte combien ?
cher | chère (f.) | caro | Ce magasin est trop cher.
bon marché | — | barato | Ces chaussures sont bon marché.
les soldes (m.) | — | las rebajas | Les soldes commencent en janvier.
le magasin | les magasins | la tienda | Le magasin ferme à vingt heures.
la cabine d’essayage | les cabines d’essayage | el probador | Les cabines d’essayage sont au fond.
payer par carte | je paie | pagar con tarjeta | Je peux payer par carte ?
la couleur | les couleurs | el color | Quelle couleur préfères-tu ?
`),
        },
        {
          code: 'T02',
          title: 'Passé composé con être y concordancia',
          theme: 'Les voyages et le temps',
          grammar: {
            title: 'Passé composé con être y concordancia del participio',
            intro: 'Unos pocos verbos (sobre todo de movimiento y cambio de estado) y TODOS los pronominales forman el passé composé con être. En ese caso el participio concuerda con el sujeto como un adjetivo.',
            rules: [
              'Verbos con être (la "casa de être"): aller, venir, arriver, partir, entrer, sortir, monter, descendre, naître, mourir, rester, tomber, retourner, passer (por un sitio), y sus derivados (revenir, devenir, rentrer).',
              'Todos los verbos pronominales: "Je me suis levé(e)", "Nous nous sommes promenés".',
              'Concordancia con el sujeto: + e (femenino), + s (plural), + es (femenino plural): "Elle est partie", "Ils sont arrivés", "Elles sont restées".',
              'Con "on" (= nosotros) la concordancia es opcional pero frecuente: "On est partis tôt".',
              'Si sortir, monter, descendre, passer, rentrer llevan objeto directo, usan avoir: "J’ai sorti la valise" / "Je suis sorti".',
            ],
            tables: [
              {
                title: 'partir con être',
                head: ['Pronombre', 'Masculino', 'Femenino'],
                rows: [
                  ['je', 'suis parti', 'suis partie'],
                  ['tu', 'es parti', 'es partie'],
                  ['il / elle', 'est parti', 'est partie'],
                  ['nous', 'sommes partis', 'sommes parties'],
                  ['vous', 'êtes parti(s)', 'êtes partie(s)'],
                  ['ils / elles', 'sont partis', 'sont parties'],
                ],
              },
              {
                title: 'Verbos de movimiento con être',
                head: ['Verbo', 'Participio', 'Ejemplo'],
                rows: [
                  ['aller / venir', 'allé / venu', 'Nous sommes allés à Nice.'],
                  ['arriver / partir', 'arrivé / parti', 'Le train est arrivé en retard.'],
                  ['entrer / sortir', 'entré / sorti', 'Elle est sortie à huit heures.'],
                  ['naître / mourir', 'né / mort', 'Je suis né à Valence.'],
                  ['rester / tomber', 'resté / tombé', 'Ils sont restés une semaine.'],
                ],
              },
            ],
            examples: [
              ['L’été dernier, nous sommes allés en Bretagne en train.', 'El verano pasado fuimos a Bretaña en tren.'],
              ['Ma sœur est arrivée à l’hôtel à minuit.', 'Mi hermana llegó al hotel a medianoche.'],
              ['Le matin, on s’est levés tôt pour visiter le Mont-Saint-Michel.', 'Por la mañana nos levantamos pronto para visitar el Mont-Saint-Michel.'],
              ['Mon vol est parti avec deux heures de retard.', 'Mi vuelo salió con dos horas de retraso.'],
            ],
            traps: [
              '✗ "J’ai allé" → ✓ "Je suis allé(e)"; ✗ "Elle est arrivé" → ✓ "Elle est arrivée".',
              '"Elle s’est lavée" (concuerda) pero "Elle s’est lavé les mains" (sin -e): si el objeto directo va detrás del verbo, no hay concordancia.',
              'Preposiciones de destino: à + ciudad, en + país femenino, au + país masculino ("Je suis allé au Portugal").',
              'Falsos amigos: "arriver" también significa "pasar, ocurrir" ("Qu’est-ce qui est arrivé ?"); "le billet" es el billete de tren/avión y también el de banco.',
            ],
          },
          vocab: vocab(`
le voyage | les voyages | el viaje | Bon voyage !
voyager | je voyage | viajar | J’aime voyager en train.
les vacances (f.) | — | las vacaciones | Où vas-tu en vacances ?
l’avion (m.) | les avions | el avión | L’avion décolle à midi.
le train | les trains | el tren | Le train est en retard.
le billet | les billets | el billete | J’ai acheté les billets en ligne.
la valise | les valises | la maleta | Ma valise est trop lourde.
l’hôtel (m.) | les hôtels | el hotel | L’hôtel est près de la gare.
réserver | je réserve | reservar | J’ai réservé une chambre double.
la chambre | les chambres | la habitación | La chambre a une vue sur la mer.
partir | je pars | irse, salir | Nous partons demain matin.
arriver | j’arrive | llegar | On arrive à Paris à dix heures.
l’heure (f.) | les heures | la hora | À quelle heure part le bus ?
le matin | les matins | la mañana | Je pars tôt le matin.
l’après-midi (m.) | les après-midi | la tarde | On visite le musée l’après-midi.
le soir | les soirs | la tarde-noche | Le soir, on dîne au restaurant.
aujourd’hui | — | hoy | Aujourd’hui, il fait beau.
demain | — | mañana | Demain, on va à la plage.
la semaine | les semaines | la semana | Je pars pour une semaine.
le mois | les mois | el mes | En quel mois tu pars ?
il fait beau | il fait chaud / froid | hace buen tiempo | Il fait beau et chaud à Nice.
`),
        },
      ],
    },
  ]
