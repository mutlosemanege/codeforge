-- CodePfad Beispiel-Datenbank: Online-Shop
-- Tabellen: kunden, kategorien, produkte, bestellungen, bestellpositionen
-- Dialekt: SQLite (100 % lokal im Browser)

PRAGMA foreign_keys = ON;

CREATE TABLE kunden (
  id INTEGER PRIMARY KEY,
  vorname TEXT NOT NULL,
  nachname TEXT NOT NULL,
  stadt TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  registriert_am TEXT NOT NULL
);

CREATE TABLE kategorien (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  beschreibung TEXT NOT NULL
);

CREATE TABLE produkte (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  kategorie_id INTEGER NOT NULL REFERENCES kategorien(id),
  preis_euro REAL NOT NULL,
  lagerbestand INTEGER NOT NULL
);

CREATE TABLE bestellungen (
  id INTEGER PRIMARY KEY,
  kunde_id INTEGER NOT NULL REFERENCES kunden(id),
  bestelldatum TEXT NOT NULL,
  status TEXT NOT NULL
);

CREATE TABLE bestellpositionen (
  id INTEGER PRIMARY KEY,
  bestellung_id INTEGER NOT NULL REFERENCES bestellungen(id),
  produkt_id INTEGER NOT NULL REFERENCES produkte(id),
  menge INTEGER NOT NULL,
  einzelpreis_euro REAL NOT NULL
);

INSERT INTO kunden (id, vorname, nachname, stadt, email, registriert_am) VALUES
  (1, 'Nina', 'Bergmann', 'Berlin', 'nina.bergmann@beispiel.de', '2025-02-10'),
  (2, 'Felix', 'Krüger', 'Hamburg', 'felix.krueger@beispiel.de', '2025-05-19'),
  (3, 'Sofia', 'Lindner', 'München', 'sofia.lindner@beispiel.de', '2025-08-04'),
  (4, 'David', 'Neumann', 'Köln', 'david.neumann@beispiel.de', '2026-01-12'),
  (5, 'Elena', 'Vogel', 'Berlin', 'elena.vogel@beispiel.de', '2026-04-28'),
  (6, 'Paul', 'Seidel', 'Leipzig', 'paul.seidel@beispiel.de', '2026-07-15');

INSERT INTO kategorien (id, name, beschreibung) VALUES
  (1, 'Tastaturen', 'Mechanische und kompakte Tastaturen für den Schreibtisch'),
  (2, 'Audio', 'Kopfhörer, Mikrofone und Lautsprecher'),
  (3, 'Zubehör', 'Kabel, Ständer, USB-Hubs und Matten'),
  (4, 'Bücher', 'Fachbücher rund um Programmierung und Design');

INSERT INTO produkte (id, name, kategorie_id, preis_euro, lagerbestand) VALUES
  (1, 'Kompakt-Tastatur 75 %', 1, 119.00, 14),
  (2, 'Leise Büro-Tastatur', 1, 69.50, 22),
  (3, 'Studio-Kopfhörer Over-Ear', 2, 149.00, 9),
  (4, 'USB-C Podcast-Mikrofon', 2, 89.00, 11),
  (5, 'Aluminium-Laptopständer', 3, 39.90, 31),
  (6, 'USB-C 7-in-1 Hub', 3, 44.50, 18),
  (7, 'Filz-Schreibtischmatte', 3, 29.00, 25),
  (8, 'Clean Code Praxisbuch', 4, 34.90, 16),
  (9, 'SQL verständlich erklärt', 4, 24.90, 27),
  (10, 'Typografie für Web-Apps', 4, 32.00, 0);

INSERT INTO bestellungen (id, kunde_id, bestelldatum, status) VALUES
  (1, 1, '2026-10-02', 'geliefert'),
  (2, 2, '2026-10-14', 'geliefert'),
  (3, 3, '2026-10-29', 'geliefert'),
  (4, 1, '2026-11-08', 'geliefert'),
  (5, 4, '2026-11-19', 'unterwegs'),
  (6, 5, '2026-11-27', 'offen'),
  (7, 2, '2026-12-01', 'offen');

INSERT INTO bestellpositionen (id, bestellung_id, produkt_id, menge, einzelpreis_euro) VALUES
  (1, 1, 1, 1, 119.00),
  (2, 1, 7, 1, 29.00),
  (3, 2, 3, 1, 149.00),
  (4, 2, 9, 2, 24.90),
  (5, 3, 5, 1, 39.90),
  (6, 3, 6, 1, 44.50),
  (7, 4, 8, 1, 34.90),
  (8, 5, 4, 1, 89.00),
  (9, 5, 7, 2, 29.00),
  (10, 6, 2, 1, 69.50),
  (11, 7, 9, 1, 24.90);
