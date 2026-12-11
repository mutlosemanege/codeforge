-- CodePfad Beispiel-Datenbank: Stadtbibliothek
-- Tabellen: autoren, buecher, mitglieder, ausleihen
-- Dialekt: SQLite (100 % lokal im Browser)

PRAGMA foreign_keys = ON;

CREATE TABLE autoren (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  herkunftsland TEXT NOT NULL,
  geburtsjahr INTEGER
);

CREATE TABLE buecher (
  id INTEGER PRIMARY KEY,
  titel TEXT NOT NULL,
  autor_id INTEGER NOT NULL REFERENCES autoren(id),
  genre TEXT NOT NULL,
  erscheinungsjahr INTEGER NOT NULL,
  seiten INTEGER NOT NULL,
  verfuegbar INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE mitglieder (
  id INTEGER PRIMARY KEY,
  vorname TEXT NOT NULL,
  nachname TEXT NOT NULL,
  stadt TEXT NOT NULL,
  beitrittsdatum TEXT NOT NULL
);

CREATE TABLE ausleihen (
  id INTEGER PRIMARY KEY,
  buch_id INTEGER NOT NULL REFERENCES buecher(id),
  mitglied_id INTEGER NOT NULL REFERENCES mitglieder(id),
  ausleihdatum TEXT NOT NULL,
  rueckgabedatum TEXT
);

INSERT INTO autoren (id, name, herkunftsland, geburtsjahr) VALUES
  (1, 'Michael Ende', 'Deutschland', 1929),
  (2, 'Cornelia Funke', 'Deutschland', 1958),
  (3, 'Marc-Uwe Kling', 'Deutschland', 1982),
  (4, 'Ursula K. Le Guin', 'USA', 1929),
  (5, 'Juli Zeh', 'Deutschland', 1974),
  (6, 'Andy Weir', 'USA', 1972);

INSERT INTO buecher (id, titel, autor_id, genre, erscheinungsjahr, seiten, verfuegbar) VALUES
  (1, 'Momo', 1, 'Fantasy', 1973, 304, 1),
  (2, 'Die unendliche Geschichte', 1, 'Fantasy', 1979, 480, 0),
  (3, 'Tintenherz', 2, 'Fantasy', 2003, 576, 1),
  (4, 'Herr der Diebe', 2, 'Abenteuer', 2000, 416, 1),
  (5, 'QualityLand', 3, 'Satire', 2017, 384, 0),
  (6, 'Die Känguru-Chroniken', 3, 'Humor', 2009, 272, 1),
  (7, 'Erdsee', 4, 'Fantasy', 1968, 256, 1),
  (8, 'Corpus Delicti', 5, 'Dystopie', 2009, 264, 1),
  (9, 'Der Marsianer', 6, 'Science-Fiction', 2011, 512, 0),
  (10, 'Der Astronaut', 6, 'Science-Fiction', 2021, 560, 1);

INSERT INTO mitglieder (id, vorname, nachname, stadt, beitrittsdatum) VALUES
  (1, 'Lukas', 'Weber', 'Hamburg', '2024-03-14'),
  (2, 'Hannah', 'Schneider', 'Berlin', '2024-06-02'),
  (3, 'Jonas', 'Fischer', 'München', '2025-01-19'),
  (4, 'Miriam', 'Becker', 'Hamburg', '2025-04-08'),
  (5, 'Timo', 'Hoffmann', 'Köln', '2025-09-23'),
  (6, 'Clara', 'Richter', 'Berlin', '2026-02-11');

INSERT INTO ausleihen (id, buch_id, mitglied_id, ausleihdatum, rueckgabedatum) VALUES
  (1, 1, 1, '2026-08-05', '2026-08-21'),
  (2, 3, 2, '2026-09-01', '2026-09-18'),
  (3, 6, 3, '2026-09-12', '2026-09-29'),
  (4, 8, 4, '2026-10-03', '2026-10-19'),
  (5, 7, 5, '2026-10-15', '2026-11-02'),
  (6, 2, 1, '2026-11-18', NULL),
  (7, 5, 2, '2026-11-24', NULL),
  (8, 9, 6, '2026-11-29', NULL);
