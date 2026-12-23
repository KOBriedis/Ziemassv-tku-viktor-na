# Ziemassvētku viktorīna · Christmas Quiz

Spēlē ir 30 kārtas latviski un angliski. Seši ģimenes jautājumi ir sajaukti ar sešiem jautājumiem par Latvijas Ziemassvētku tradīcijām, citu zemju svētku paražām, āķīgiem uzdevumiem, desmit attēlu jautājumiem, piecām klausīšanās kārtām un vienu zīmēšanas kārtu. Sešos attēlu jautājumos jāatmin filmas nosaukums no oriģinālām pavedienu ilustrācijām. Katras kārtas noklusējuma laiks ir viena minūte.

## GitHub Pages priekšskatījums

Repozitorijs tiek publicēts ar GitHub Actions uz [GitHub Pages adresi](https://KOBriedis.github.io/Ziemassv-tku-viktor-na/). GitHub Pages ir statisks hostings, tāpēc šī adrese rāda publisko spēles saskarni, bet nevar uzturēt spēļu telpas, servera stāvokli vai tiešsaistes savienojumus. Lai spēlētu kopā vairākās ierīcēs, izmanto zemāk aprakstīto Render izvietošanu, Codespaces vai lokālo Node.js serveri.

## Pastāvīga spēles saite ar Render

Render ir Node.js hostings, kas var darbināt spēli ar vienu HTTPS adresi. [Pievieno GitHub repozitoriju Render](https://dashboard.render.com/blueprints), izvēlies **New Blueprint** un `render.yaml` konfigurāciju. Failā jau iestatīts bezmaksas plāns, Frankfurtes reģions un spēles palaišanas komanda. Pēc izvietošanas atver Render piešķirto `onrender.com` adresi un izveido spēli. Šo adresi var izmantot arī spēlētāju telefoni. Bezmaksas serveris pēc neaktivitātes var iemigt; atverot saiti tas atkal startējas. Spēles telpas glabājas servera atmiņā.

## Palaist pārlūkā no GitHub

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/KOBriedis/Ziemassv-tku-viktor-na)

1. Atver pogu un izveido GitHub Codespace. Pēc startēšanas viktorīnas serveris tiek palaists automātiski.
2. Codespace apakšējā panelī atver **PORTS** un pie porta `8787` atver **Open in Browser**.
3. Lai pievienotos ģimenes telefoni, pie porta `8787` izvēlies **Port Visibility → Public**. Tad atver viktorīnas HTTPS saiti un izveido spēli. Tās QR kods un uzaicinājuma saite darbosies internetā.
4. Kamēr spēlējat, Codespace ir jāturpina darboties. Kad esat pabeiguši, vari to apturēt [GitHub Codespaces sarakstā](https://github.com/codespaces). GitHub nodrošina ierobežotu iekļauto lietojumu personīgajiem kontiem.

Codespaces ir piemērots šīs spēles Node.js servera darbināšanai. Publicētā porta saite ir pieejama ikvienam, kam tā zināma. Pēc Codespace restartēšanas porta redzamība var atgriezties uz Private.

## Kā spēlēt lokālajā tīklā

1. Vadītāja datorā atver **Sākt.command**. No termināļa šajā mapē izpildi `node server.mjs` un atver [http://localhost:8787](http://localhost:8787). Nepieciešams Node.js 18 vai jaunāks.
2. Nospied **Izveidot spēli**. Ja izmanto televizoru vai projektoru, ieslēdz **Projektora režīmu**.
3. Dalībnieki tajā pašā Wi‑Fi tīklā noskenē QR kodu, ievada vārdu un izvēlas brīvu Ziemassvētku tēlu. Katru tēlu var paņemt viens spēlētājs katrā spēlē.
4. Uzgaidi, kamēr visi ir pievienojušies, un nospied **Sākt spēli**. Pēc iesniegšanas spēlētāja telefons uzreiz iekrāsojas zaļš vai sarkans. Pareizā atbilde ar ilustrāciju parādās, kad visi atbildējuši vai ir pagājusi minūte. Ja jautājumam ir paskaidrojums, vadītājs to atver atsevišķā slaidā. Pēc tam spied **Rādīt rezultātu tabulu**. Tajā redzams, kurš ir vadībā, kā mainījušās vietas un katra dalībnieka punkti.
5. Skaņu jautājumos vadītājs vai spēlētāji spiež **Atskaņot fragmentu**. Vadītājs ar pogu **Spēles skaņas** var pārslēgt spēles signālus.
6. Zīmēšanas kārtā spēlētāji zīmē telefonā un spiež **Iesniegt zīmējumu**. Vadītājs var vienam iesniegtajam zīmējumam piešķirt 1000 punktus.
7. Lai izslēgtu spēli, aizver termināļa logu vai spied **Ctrl+C**.

Projektora režīmā ar **atstarpes taustiņu** sāc spēli vai pārej uz nākamo slaidu. Ar **P** atskaņo skaņas fragmentu. Lai piešķirtu punktus zīmēšanas kārtā, noklikšķini uz izvēlētā zīmējuma. Ar **Esc** vai dubultklikšķi uz virsraksta atgriezies vadītāja skatā ar pogām.

iPhone telefonā atver noskenēto saiti Safari, Android telefonā to vari atvērt Chrome. Spēlēt var gan stāvus, gan pagriežot telefonu horizontāli. Spēles datoram un telefoniem jābūt vienā Wi‑Fi tīklā.

Ja telefons lapu nesasniedz, pārbaudi, vai abas ierīces lieto to pašu tīklu. Viesu tīkls var liegt ierīcēm savstarpēji sazināties. Spēles telpas un rezultāti glabājas līdz servera izslēgšanai.

## Ģimenes jautājumi

Pirms spēles vadītājs var atvērt **Jautājumi un laiks**, rediģēt vai pievienot ģimenes jautājumus un izvēlēties kārtas laiku. **Saglabāt spēlei** piemēro labojumus pašreizējai spēlei. Sākotnējais jautājumu komplekts ir failā `questions.mjs`.

## How to play

Open the quiz on one computer and choose **Create a game**. Each player joins the same Wi‑Fi network, scans the QR code, enters a name and chooses an available character. The host starts the game and shows the standings after each one-minute round. Players get a green or red full-screen result after they answer. The correct answer appears when everybody has answered or the timer runs out, with a separate explanation slide where relevant. All questions and answers appear in Latvian and English. Drawing rounds use the phone as a drawing pad, while listening rounds have a **Play sound clip** button.

## Faktu avoti

- Latvijas Ziemassvētku tradīcijas, „kaladū“, Kūču vakars, puzuri un pelēkie zirņi. [Nacionālā enciklopēdija](https://enciklopedija.lv/skirklis/273779) · [Latvijas Nacionālais kultūras centrs par puzuriem](https://www.lnkc.gov.lv/lv/jaunums/lidz-30-oktobrim-jelgava-norisinasies-izstade-puzuri) · [Latvia.eu](https://www.latvia.eu/arts-culture/traditions/) · [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A52015XC0606%2802%29)
- Japānas svētku maltīte un Gēvles āzis. [KFC kampaņas vēsture](https://global.kfc.com/stories/how-kentucky-for-christmas-began-in-japan) · [Visit Gävle](https://www.visitgavle.se/en/about-gavle-goat)
- Vecīša izsekošana un puansetija. [NORAD](https://www.norad.mil/LinkClick.aspx?fileticket=GyyiXvJg9_M%3D&portalid=29&tabid=32445#page=1) · [Revista Mexicana de Ciencias Agrícolas](https://cienciasagricolas.inifap.gob.mx/index.php/agricolas/es/article/download/2831/4795#page=2)
- Filmu pavedieni un Riekstkodis. [Ziemassvētku jampadracis](https://dom.lndb.lv/data/obj/970617.html) · [Foruma kinoteātru sižeta apraksts](https://www.forumcinemas.lv/eng/event/305008/title/christmas_huddle_1993/) · [Nacionālais kino centrs](https://www.nkc.gov.lv/lv/filmu-statistika) · [American Film Institute](https://watch.afi.com/movie/the-polar-express) · [Food Network](https://www.foodnetwork.com/fn-dish/news/best-food-moments-in-elf) · [Royal Ballet and Opera](https://www.rbo.org.uk/ballet-essentials-the-nutcracker) · [Penguin Random House](https://www.penguinrandomhouse.com/books/43047/how-the-grinch-stole-christmas-by-dr-seuss/) · [Disney](https://www.disneyplus.com/en-gb/explore/articles/home-alone-movies) · [Netflix](https://www.netflix.com/Title/80183187)
- Tradicionālo melodiju fragmenti spēlei ir ieskaņoti elektroniski. [Library of Congress](https://www.loc.gov/item/2023812429/) · [Smithsonian Air and Space kolekcija](https://collections.si.edu/search/detail/edanmdm%3Anasm_A19670148000?print=yes) · [Austrijas UNESCO komisija](https://www.unesco.at/en/culture/intangible-cultural-heritage/inventory/element/article/silent-night-the-christmas-carol) · [Ukrainas institūts](https://ui.org.ua/en/news-en/the-notes-of-shchedryk-are-now-displayed-on-one-of-the-walls-of-new-yorks-carnegie-hall/) · [Hymnary](https://hymnary.org/tune/o_tannenbaum_german)
