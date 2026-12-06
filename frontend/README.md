# CabinetTool 2.0 — frontend 0.2
Pierwszy działający prototyp Angular, niezależny od SketchUp. Na razie szafka dolna, płaskie fronty i podstawowy korpus. Nie jest zamiennikiem całego starego CabinetToola.
## Uruchomienie (Node >= 20.19 lub 22.12)
```sh
cd frontend
npm install
npm start
```
Otwórz http://localhost:4200. Testy: npm test. Build: npm run build.
Dane demonstracyjne zapisywane lokalnie w przeglądarce. Eksport JSON tworzy polecenie create zgodne z contracts/cabinet-command.schema.json. Nie ma połączenia z Ruby.
Moduł src/core/cabinet.ts zawiera obliczenia bez Angulara. Interfejs używa obliczonego modelu do podglądów i eksportu.
Zakres przyszły: szafa i narożna, dowolne podziały frontów, niezależne sekcje wnętrza, blendy, style frontów, uchwyty, materiały V-Ray, geometria szuflad, 3D i adapter SketchUp. Edycja ma podgląd 2D; ekran wyniku ma interaktywny model 3D z brył JSON (Three.js/WebGL). Szuflady mają na razie tylko fronty. Wersja robocza, nie zweryfikowana w SketchUp.

## Ekran odbioru mebla
Zapisz mebel → ekran wyniku: model 3D z możliwością ukrycia frontów, rysunki 2D, lista brył z wymiarami i położeniem, podgląd oraz eksport tego samego zamrożonego komunikatu JSON. Zapis lokalny dotyczy konfiguracji; snapshot wyniku jest przechowywany w pamięci bieżącego ekranu, eksport utrwala go jako plik. Wróć do edycji pozwala poprawić konfigurację i ponownie wygenerować wynik. Model jest w rzeczywistych proporcjach i jednostkach, nie w fizycznej skali 1:1 na ekranie. Nie ma jeszcze adaptera Ruby ani testu porównawczego w SketchUp.
