CREATE DATABASE polyp_db;

\c polyp_db

CREATE TABLE doctors (
  doctor_id       VARCHAR(50)  PRIMARY KEY,
  doctor_name     VARCHAR(100) NOT NULL,
  doctor_age      INT,
  specialization  VARCHAR(100),
  password        VARCHAR(255) NOT NULL
);

CREATE TABLE patients (
  patient_id    VARCHAR(50)  PRIMARY KEY,
  patient_name  VARCHAR(100) NOT NULL,
  patient_age   INT,
  doctor_id     VARCHAR(50)  REFERENCES doctors(doctor_id),
  test_date     DATE
);

CREATE TABLE test_results (
  test_id       SERIAL       PRIMARY KEY,
  patient_id    VARCHAR(50)  REFERENCES patients(patient_id),
  doctor_id     VARCHAR(50)  REFERENCES doctors(doctor_id),
  polyp_status  VARCHAR(20),
  polyp_type    VARCHAR(50),
  risk_level    VARCHAR(20),
  coverage_percent FLOAT,
  img_path      TEXT,
  result_date   TIMESTAMP    DEFAULT NOW()
);