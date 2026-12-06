# Kontrakt CabinetTool 2.0 — Frontend ↔ SketchUp (projekt v1)

## Cel
TypeScript oblicza konstrukcję, podziały, położenie elementów i reprezentacje techniczne. Ruby odtwarza gotowe dane, nie liczy szafki od nowa. Angular jest interfejsem, a nie miejscem reguł biznesowych. Kontrakt nie zależy od Angulara ani Three.js.

- [Schemat JSON](cabinet-command.schema.json) — struktura komunikatu, JSON Schema 2020-12.
- [Przykładowa szafka](examples/base-cabinet.json) — 600 × 800 × 560 mm, dwa fronty, półka, cokół, gotowa geometria i rysunki 2D.

## Dwa rodzaje danych w jednym komunikacie
**configuration** – dane wejściowe użytkownika, zachowywane w obiekcie SketchUp do ponownej edycji. Nie odtwarzamy parametrów z krawędzi. Fronty mają własne identyfikatory i właściwości, niezależne od wnętrza. Wersja robocza pozostawia wnętrze, wykończenie i parametry stylów otwarte na doprecyzowanie podczas odtwarzania wymagań starego CabinetToola.
**representations** – wynik obliczeń: bryły i linie ze współrzędnymi. Podgląd w przeglądarce i adapter Ruby mają używać tych samych wyników.

## Układ współrzędnych
Wszystkie długości w mm; konwersja na wewnętrzne jednostki SketchUp tylko w adapterze. Lokalny początek: lewy dolny przedni narożnik bazowej obwiedni mebla (bez dodatkowych blend). X w prawo, Y od frontu ku tyłowi, Z do góry. Blendy lub wystające elementy mogą wyjść poza tę obwiednię. `bounds` oznacza rzeczywisty obrys brył wizualizacyjnych z uwzględnieniem takich elementów. Wymiary wejściowe nie muszą odpowiadać bounds; w przykładzie są takie same. Cokoły mieszczą się w wysokości całkowitej, a front w głębokości. Położenie w modelu, obrót i odbicie wynikają z transformacji obiektu nadrzędnego w SketchUp, a nie z globalnych współrzędnych w JSON.

## Geometria
- box: lokalny początek i dodatnie wymiary w osiach.
- extrusion: uporządkowany obrys płaski w 3D, bez powtórzonego punktu końcowego, oraz wektor wyciągnięcia. Profil ma być prosty, płaski, niezerowy; kierunek wyciągnięcia nie może leżeć w jego płaszczyźnie. Złożone bryły mogą być złożone z kilku elementów. Otwory, profile uchwytów i import assetów nie są jeszcze zakontraktowane.
- segment: odcinek w przestrzeni.
- technical2d: jawne rzuty, widoki i przekroje, linie z rolami outline, division, opening i detail. Współrzędne 2D (u,v) przekształcamy do lokalnego 3D przez originMm + u*uAxis + v*vAxis. Osie są prostopadłymi wektorami jednostkowymi. Rzut z góry i widok frontu są niezależnymi danymi, nie wynikiem redukcji krawędzi 3D. Nie pokazujemy ich wszystkich jednocześnie; integracja z widokami/sekcjami i zasłanianie przez inne meble wymagają testów. Opcjonalne technical3d przewidziane dla uproszczonej bryły, bez wymogu implementacji teraz.
- role opisuje funkcję elementu niezależnie od nazw pomieszczeń i tagów. Nazwy i przypisanie tagów SketchUp ustala adapter, rozdzielając pomieszczenie/grupę, reprezentację i role (w razie potrzeby grupy zagnieżdżone). Surowa geometria pozostaje bez tagów.
- Materiał wskazywany przez materialId; kolor jest minimalnym działającym kontraktem. Tekstury/V-Ray i biblioteka uchwytów wymagają rozszerzenia.

## Tworzenie, edycja i kopiowanie
create nie ma target; Ruby wstawia nowy mebel. update zawiera target.entityToken – nietrwały identyfikator celu wydany przez Ruby dla konkretnego obiektu w bieżącym modelu, nie identyfikator kopiowany w metadanych. Ruby ma zachować nadrzędny obiekt i jego transformację, aktualizować tylko własne podgrupy, nie nadpisywać ręcznych dodatków. Kopia przez Ctrl+C / Ctrl+V zachowuje konfigurację i reprezentacje; edycja kopii nie może zmieniać oryginału. Identyfikatory elementów są lokalne dla jednego mebla, nie są globalnymi identyfikatorami encji SketchUp. room i group są opcjonalne, kopiowanie nie wymaga menedżera pomieszczeń. Ponowne przypisanie i zastosowanie ustawień docelowej grupy jest decyzją użytkownika.

## Walidacja i odpowiedź adaptera
Schemat kontroluje strukturę, nie całą geometrię. Przed modyfikacją modelu adapter sprawdza wersję, istnienie celu, skończoność liczb, unikalność identyfikatorów w obrębie reprezentacji, poprawność odwołań materiałów, wymiary i poprawność geometrii. Nieznana wersja/typ bryły = błąd przed zapisem. Nie stosować częściowego zapisu; jedna operacja SketchUp/Undo. Proponowana odpowiedź: { "ok": true, "entityToken": "..." } albo { "ok": false, "error": { "code": "...", "message": "...", "path": "..." } }. Format odpowiedzi do doprecyzowania przy integracji.

## Zakres
Pierwszy kontrakt do rozwijania frontendu i testów, nie kompletna specyfikacja CabinetToola. Nie oznacza jeszcze kompatybilności z całym historycznym generatorem, eksportu do LayOut ani działającej integracji. Przykład to ręcznie policzona konfiguracja testowa, a nie wynik uruchomienia starego Ruby. Zmiany niezgodne z kontraktem wymagają zmiany wersji.
