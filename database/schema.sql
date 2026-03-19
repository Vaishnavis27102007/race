-- Teams
CREATE TABLE teams (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    engine VARCHAR(100),
    color VARCHAR(7),
    logo_url TEXT
);
-- Drivers
CREATE TABLE drivers (
    id SERIAL PRIMARY KEY,
    abbreviation VARCHAR(3) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    number INTEGER,
    nationality VARCHAR(50),
    image_url TEXT,
    team_id INTEGER REFERENCES teams(id)
);
-- Circuits
CREATE TABLE circuits (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    country VARCHAR(100),
    length_km FLOAT,
    total_laps INTEGER,
    image_url TEXT,
    map_url TEXT
);
-- Races
CREATE TABLE races (
    id SERIAL PRIMARY KEY,
    season INTEGER NOT NULL,
    round INTEGER NOT NULL,
    race_name VARCHAR(100) NOT NULL,
    circuit_id INTEGER REFERENCES circuits(id),
    race_date DATE,
    weather VARCHAR(50)
);
-- Race Results
CREATE TABLE race_results (
    id SERIAL PRIMARY KEY,
    race_id INTEGER REFERENCES races(id),
    driver_id INTEGER REFERENCES drivers(id),
    team_id INTEGER REFERENCES teams(id),
    position INTEGER,
    grid_position INTEGER,
    points FLOAT,
    laps_completed INTEGER,
    status VARCHAR(50)
);
-- Lap Times (most important table)
CREATE TABLE lap_times (
    id SERIAL PRIMARY KEY,
    race_id INTEGER REFERENCES races(id),
    driver_id INTEGER REFERENCES drivers(id),
    lap_number INTEGER,
    lap_time_ms FLOAT,
    sector1_ms FLOAT,
    sector2_ms FLOAT,
    sector3_ms FLOAT,
    compound VARCHAR(20),
    position INTEGER,
    is_pit_lap BOOLEAN DEFAULT FALSE
);
-- Pit Stops
CREATE TABLE pit_stops (
    id SERIAL PRIMARY KEY,
    race_id INTEGER REFERENCES races(id),
    driver_id INTEGER REFERENCES drivers(id),
    lap INTEGER,
    duration_ms FLOAT,
    tire_from VARCHAR(20),
    tire_to VARCHAR(20)
);
-- Tire Stints
CREATE TABLE tire_stints (
    id SERIAL PRIMARY KEY,
    race_id INTEGER REFERENCES races(id),
    driver_id INTEGER REFERENCES drivers(id),
    compound VARCHAR(20),
    start_lap INTEGER,
    end_lap INTEGER,
    stint_length INTEGER
);