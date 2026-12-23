const question = (lv, en, answers, correct) => ({
  lv, en, answers: answers.map(([lv, en]) => ({ lv, en })), correct
});

const choice = (category, lv, en, answers, correct, options = {}) => ({
  ...question(lv, en, answers, correct), category, kind: 'choice', ...options
});

const fact = (lv, en) => ({ lv, en });

const family = (scene, lv, en, answers, correct) => ({
  ...question(lv, en, answers, correct), answerScene: `family-${scene}`
});

export const generalQuestions = [
  choice('latvia', 'Ko senāk Ziemassvētkos vilka apkārt sētai un pēc tam sadedzināja?', 'What did Latvians traditionally drag around the farmstead at Christmas and then burn?', [
    ['Salmu cepuri', 'A straw hat'], ['Bluķi', 'A log'], ['Egļu vainagu', 'A fir wreath'], ['Kamanas', 'A sleigh']
  ], 1, { answerScene: 'traditions-1', fact: fact('Bluķī simboliski savāca aizejošā gada likstas, lai tās kopā ar bluķi sadegtu.', 'The log symbolically picked up the year’s troubles, which were then burned with it.') }),
  choice('latvia', 'Kā izskatījās viesi, kuri Ziemassvētkos gāja ķekatās?', 'What did people wear when visiting neighbours as ķekatas at Christmas in Latvia?', [
    ['Visi vienādās baltās zeķēs', 'Matching white socks'], ['Ar zelta kroņiem', 'Golden crowns'], ['Pidžamās', 'Pyjamas'], ['Maskās un pārģērbti', 'Masks and disguises']
  ], 3, { answerScene: 'traditions-2', fact: fact('Maskotie viesi gāja no mājas uz māju, lai saimniekiem nestu veiksmi un veselību.', 'Masked visitors went from house to house to wish their hosts good luck and health.') }),
  choice('latvia', 'Mūsu svētku galdā ir pelēkie zirņi. Ko tiem tradicionāli pasniedz klāt?', 'Grey peas are on the Latvian Christmas table. What is traditionally served with them?', [
    ['Piparmētru mērci', 'Mint sauce'], ['Dzērveņu ievārījumu', 'Cranberry jam'], ['Speķi', 'Bacon'], ['Saldējumu', 'Ice cream']
  ], 2, { answerScene: 'traditions-3', fact: fact('Nosaukums “Latvijas lielie pelēkie zirņi” ir aizsargāts Eiropas Savienībā.', 'The name “Latvijas lielie pelēkie zirņi”, Latvian large grey peas, is protected in the European Union.') }),
  choice('story', 'Kurā Latvijas filmā pieci bērni cenšas palīdzēt tētim, kurš pelna iztiku ar klavierstundām?', 'In which Latvian film do five children try to help their father, who earns a living giving piano lessons?', [
    ['“Ziemassvētku jampadracis”', 'Christmas Huddle'], ['“Circenīša Ziemassvētki”', 'Accidental Santa'], ['“Ziemassvētki džungļos”', 'Christmas in the Jungle'], ['“Klauss”', 'Klaus']
  ], 0, { image: '/quiz-christmas-huddle.jpg' }),
  choice('latvia', 'Kā sauc attēlā redzamo latviešu svētku rotājumu, kas karājas pie griestiem?', 'What is the Latvian festive decoration hanging from the ceiling called?', [
    ['Sakta', 'A brooch'], ['Salmu zvaigzne', 'A straw star'], ['Puzurs', 'A puzurs'], ['Adventes vainags', 'An Advent wreath']
  ], 2, { promptScene: 'latvia-1', answerScene: 'latvia-1', fact: fact('Puzurus darina no salmiem vai niedrēm. Puzuru darināšana Jelgavā kopš 2021. gada ir Latvijas nemateriālā kultūras mantojuma sarakstā.', 'Puzuri are made from straw or reeds. The craft of making them in Jelgava joined Latvia’s intangible cultural heritage list in 2021.') }),
  choice('latvia', 'Kuru piedziedājumu bieži dzied Latgales Ziemassvētku tautasdziesmās?', 'Which refrain is common in Christmas folk songs from Latgale, in eastern Latvia?', [
    ['„Kaladū!“', '“Kaladū!”'], ['„Līgo!“', '“Līgo!”'], ['„Aijā, žūžū!“', '“Aijā, žūžū!”'], ['„Labu rītu!“', '“Good morning!”']
  ], 0, { answerScene: 'latvia-2', fact: fact('Piedziedājumi atšķiras pa novadiem. Piemēram, Vidzemes malienē pierakstīts „totari“.', 'Refrains vary by region. For example, “totari” was recorded in eastern Vidzeme.') }),
  choice('world', 'Kādu ēdienu Japānā Ziemassvētkos popularizēja 1974. gada reklāmas kampaņa?', 'What food did a 1974 advertising campaign turn into a Christmas favourite in Japan?', [
    ['Zemeņu suši', 'Strawberry sushi'], ['Kečupa nūdeles', 'Ketchup noodles'], ['Šokolādes pelmeņus', 'Chocolate dumplings'], ['Ceptu vistu', 'Fried chicken']
  ], 3, { answerScene: 'traditions-7', fact: fact('Kampaņa “Kentucky for Christmas” sākās ar vistas spainīti un vīna pudeli svētku galdam.', 'The “Kentucky for Christmas” campaign started with a chicken bucket and a bottle of wine for the holiday table.') }),
  choice('world', 'Kurā valstī Ziemassvētku laikā pilsētas laukumā uzstāda šo milzu āzi no salmiem?', 'In which country does a city put up this giant straw goat at Christmas?', [
    ['Dānijā', 'Denmark'], ['Zviedrijā', 'Sweden'], ['Īrijā', 'Ireland'], ['Austrijā', 'Austria']
  ], 1, { promptScene: 'traditions-8', answerScene: 'traditions-8', fact: fact('Gēvlē pirmo lielo āzi uzstādīja 1966. gadā. Ziemassvētku laikā tam var sekot arī tīmekļkamerā.', 'The first giant goat went up in Gävle in 1966. You can also follow it on a webcam during the Christmas season.') }),
  choice('world', 'Kā radās tradīcija, kurā Ziemeļamerikas militārais dienests seko Ziemassvētku vecīša ceļam?', 'What started the tradition of a North American military command tracking Santa’s journey?', [
    ['Radarā pamanīja milzu ragavas', 'Radar spotted a giant sleigh'], ['Rūķi nosūtīja oficiālu vēstuli', 'Elves sent an official letter'], ['Bērns, meklējot vecīti, piezvanīja uz militāru dežūrcentru', 'A child looking for Santa called a military command centre'], ['Astronauts nofotografēja Rūdolfu', 'An astronaut photographed Rudolph']
  ], 2, { answerScene: 'traditions-9', fact: fact('Zvans atskanēja 1955. gadā. Dežūrvirsnieks nolēma bērnam pastāstīt, kur varētu būt vecītis.', 'The call came in 1955. The officer on duty decided to tell the child where Santa might be.') }),
  choice('story', 'Kuras filmas Ziemassvētku zaglis varētu būt atstājis šos pavedienus?', 'Which film’s Christmas thief might have left these clues?', [
    ['“Elfs”', 'Elf'], ['“Klauss”', 'Klaus'], ['“Viens pats mājās”', 'Home Alone'], ['“Grinčs”', 'The Grinch']
  ], 3, { promptScene: 'movies-1', answerScene: 'stories-1' }),
  choice('story', 'Ieskaties trepēs. Kurā filmā šādi priekšmeti noder mājas aizstāvēšanai?', 'Look at the stairs. In which film do objects like these help defend a house?', [
    ['“Viens pats mājās”', 'Home Alone'], ['“Polārais ekspresis”', 'The Polar Express'], ['“Elfs”', 'Elf'], ['“Grinčs”', 'The Grinch']
  ], 0, { promptScene: 'movies-2', answerScene: 'stories-2' }),
  choice('story', 'Kuru animācijas filmu atgādina šis rotaļlietu galds un pastnieka soma?', 'Which animated film do this toy workshop and mailbag bring to mind?', [
    ['“Polārais ekspresis”', 'The Polar Express'], ['“Klauss”', 'Klaus'], ['“Ledus sirds”', 'Frozen'], ['“Riekstkodis”', 'The Nutcracker']
  ], 1, { promptScene: 'stories-3', answerScene: 'stories-3' }),
  choice('riddle', 'Divi tēvi un divi dēli katrs atvēra pa dāvanai. Zem egles bija tikai trīs dāvanas. Kā tas iespējams?', 'Two fathers and two sons each opened a gift. There were only three gifts. How is that possible?', [
    ['Viena dāvana skaitījās divreiz', 'One gift counted twice'], ['Viens cilvēks neatvēra savu dāvanu', 'One person did not open theirs'], ['Viņi katrs atvēra divas', 'They opened two each'], ['Tur bija vectēvs, tēvs un dēls', 'They were a grandfather, a father and a son']
  ], 3, { answerScene: 'family-8', fact: fact('Vidējais cilvēks reizē ir gan sava tēva dēls, gan sava dēla tēvs.', 'The person in the middle is both a son to his father and a father to his son.') }),
  choice('latvia', 'Ziemassvētku priekšvakaru sauca arī par Kūču vakaru. Kas bija kūča?', 'Christmas Eve in Latvia was also known as Kūču vakars. What was kūča?', [
    ['Dzērveņu dzēriens', 'A cranberry drink'], ['Ēdiens no miežu graudiem', 'A barley dish'], ['Siera plācenis', 'A cheese patty'], ['Salda riekstu maize', 'A sweet nut bread']
  ], 1, { answerScene: 'latvia-3' }),
  choice('picture', 'Kā sauc šo sarkano augu, ko bieži dāvina Ziemassvētkos?', 'What is this red plant often given as a Christmas gift?', [
    ['Ciklamena', 'Cyclamen'], ['Ziemassvētku kaktuss', 'Christmas cactus'], ['Puansetija', 'Poinsettia'], ['Amarillis', 'Amaryllis']
  ], 2, { image: '/quiz-poinsettia.jpg', fact: fact('Koši sarkanās daļas ir pārveidotas lapas. Mazie īstie ziedi ir to vidū.', 'The showy red parts are modified leaves. The tiny true flowers are in the middle.') }),
  choice('picture', 'Kā sauc attēlā redzamo koka tēlu, kura vārdā nosaukts Čaikovska balets?', 'What is this wooden figure, which gives a Tchaikovsky ballet its name, called?', [
    ['Skursteņslauķis', 'Chimney sweep'], ['Sniega karalis', 'Snow King'], ['Alvas zaldātiņš', 'Tin Soldier'], ['Riekstkodis', 'The Nutcracker']
  ], 3, { image: '/quiz-nutcracker.jpg' }),
  choice('story', 'Vilciens sniegā un sudraba zvaniņš. Kura Ziemassvētku filma?', 'A train in the snow and a silver bell. Which Christmas film is it?', [
    ['“Polārais ekspresis”', 'The Polar Express'], ['“Ledus sirds”', 'Frozen'], ['“Klauss”', 'Klaus'], ['“Ziemassvētku dziesma”', 'A Christmas Carol']
  ], 0, { promptScene: 'movies-3', answerScene: 'movies-3' }),
  choice('story', 'Kurā Ziemassvētku komēdijā varonis brokastīs ēd spageti ar sīrupu un konfektēm?', 'In which Christmas comedy does a character eat spaghetti with syrup and candy for breakfast?', [
    ['“Viens pats mājās”', 'Home Alone'], ['“Elfs”', 'Elf'], ['“Grinčs”', 'The Grinch'], ['“Klauss”', 'Klaus']
  ], 1, { promptScene: 'movies-4', answerScene: 'movies-4' }),
  choice('audio', 'Kuru Ziemassvētku melodiju astronauti nospēlēja kosmosā 1965. gadā?', 'Which Christmas tune did astronauts play in space in 1965?', [
    ['“Klusa nakts”', 'Silent Night'], ['“Ak, eglīte”', 'O Christmas Tree'], ['“Jingle Bells”', 'Jingle Bells'], ['“Priecīgus Ziemassvētkus”', 'We Wish You a Merry Christmas']
  ], 2, { answerScene: 'stories-5', audio: '/clue-01.wav', fact: fact('Gemini 6 astronauti to nospēlēja ar mutes harmonikām un maziem zvaniņiem.', 'The Gemini 6 astronauts played it with a harmonica and a set of small bells.') }),
  choice('audio', 'Kuru Ziemassvētku dziesmu atpazīsti pēc šīs lēnās melodijas?', 'Which Christmas carol do you recognise from this slow tune?', [
    ['“Ak, eglīte”', 'O Christmas Tree'], ['“Jingle Bells”', 'Jingle Bells'], ['“O Holy Night”', 'O Holy Night'], ['“Klusa nakts, svēta nakts”', 'Silent Night']
  ], 3, { answerScene: 'stories-6', audio: '/clue-02.wav', fact: fact('“Klusa nakts” pirmoreiz izskanēja 1818. gadā Oberndorfā pie Zalcburgas.', '“Silent Night” was first performed in 1818 in Oberndorf, near Salzburg.') }),
  choice('audio', 'Iedomājies, ka rūķis ierakstīja šo skaņu pagalmā. Kas skan?', 'Imagine an elf recorded this sound in the yard. What do you hear?', [
    ['Kamanu zvaniņi', 'Sleigh bells'], ['Plīst dāvanu papīrs', 'Gift wrap tearing'], ['Krakšķ ledus', 'Ice cracking'], ['Aizcērtas durvis', 'A door slamming']
  ], 0, { answerScene: 'stories-7', audio: '/clue-03.wav' }),
  choice('audio', 'Kuru Ziemassvētku skaņdarbu sāk šis četru nošu motīvs?', 'Which Christmas piece opens with this four-note pattern?', [
    ['“Saldumu fejas deja”', 'Dance of the Sugar Plum Fairy'], ['“Carol of the Bells”', 'Carol of the Bells'], ['“Klusa nakts”', 'Silent Night'], ['“Jingle Bells”', 'Jingle Bells']
  ], 1, { answerScene: 'stories-9', audio: '/clue-04.wav', fact: fact('Tā pamatā ir ukraiņu dziesma “Ščedrik” Mikolas Leontoviča kora apdarē.', 'It is based on the Ukrainian song “Shchedryk”, arranged for choir by Mykola Leontovych.') }),
  choice('audio', 'Noklausies fragmentu. Kā sauc šo Ziemassvētku dziesmu?', 'Listen to the clip. What is the name of this Christmas carol?', [
    ['“Deck the Halls”', 'Deck the Halls'], ['“Priecīgus Ziemassvētkus”', 'We Wish You a Merry Christmas'], ['“Ak, eglīte”', 'O Christmas Tree'], ['“Klusa nakts”', 'Silent Night']
  ], 2, { answerScene: 'family-9', audio: '/clue-05.wav' }),
  { kind: 'draw', category: 'draw',
    lv: 'Uzzīmē Ziemassvētku vecīti, kurš iesprūdis skurstenī!',
    en: 'Draw Santa stuck in a chimney!' }
];

export const familyQuestions = [
  family(1, 'Kam mūsu ģimenē ir iesauka “Duka”?', 'Who in our family goes by the nickname “Duka”?', [
    ['Jana', 'Jana'], ['Ieva', 'Ieva'], ['Elvīra', 'Elvīra'], ['Elizabete', 'Elizabete']
  ], 2),
  family(2, 'Kā sauc Janas māsu?', 'What is the name of Jana’s sister?', [
    ['Elvīra', 'Elvīra'], ['Ieva', 'Ieva'], ['Elizabete', 'Elizabete'], ['Veronika', 'Veronika']
  ], 1),
  family(3, 'Kuram no šiem radiem dzimšanas diena ir vistuvāk Ziemassvētkiem?', 'Which of these relatives has a birthday closest to Christmas?', [
    ['Dāvidam', 'Dāvids'], ['Elizabetei', 'Elizabete'], ['Veronikai', 'Veronika'], ['Ievai', 'Ieva']
  ], 0),
  family(4, 'Kuram no šiem radiem dzimšanas diena ir starp Ziemassvētkiem un Jauno gadu?', 'Which of these relatives has a birthday between Christmas and New Year’s Day?', [
    ['Janai', 'Jana'], ['Veronikai', 'Veronika'], ['Elvīrai', 'Elvīra'], ['Elizabetei', 'Elizabete']
  ], 3),
  family(5, 'Kurš no radiem dzimšanas dienu svin 1. janvārī?', 'Which relative celebrates their birthday on 1 January?', [
    ['Dāvids', 'Dāvids'], ['Ieva', 'Ieva'], ['Vecmāmiņa Veronika', 'Grandma Veronika'], ['Elizabete', 'Elizabete']
  ], 2),
  family(6, 'Kā sauc vecmāmiņas Veronikas kaķi?', 'What is Grandma Veronika’s cat called?', [
    ['Minka', 'Minka'], ['Masja', 'Masja'], ['Muša', 'Muša'], ['Muris', 'Muris']
  ], 1)
];
