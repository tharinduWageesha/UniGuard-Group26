-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: uniguard
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `uniguard`
--

/*!40000 DROP DATABASE IF EXISTS `uniguard`*/;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `uniguard` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `uniguard`;

--
-- Table structure for table `admins`
--

DROP TABLE IF EXISTS `admins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admins` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fname` varchar(100) NOT NULL,
  `lname` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `status` varchar(20) DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_picture` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admins`
--

LOCK TABLES `admins` WRITE;
/*!40000 ALTER TABLE `admins` DISABLE KEYS */;
INSERT INTO `admins` VALUES (3,'Admin','System','admin@uniguard.lk','200012345678','admin@uniguard.lk','$2y$10$3i/N01rKZqilxGmA7YAaROLaXmCoJzuTTm4O0xTv25TqsDpraNW1O',NULL,'Active','2026-09-20 17:19:59',NULL);
/*!40000 ALTER TABLE `admins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cso_directives`
--

DROP TABLE IF EXISTS `cso_directives`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cso_directives` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `directive_code` varchar(50) NOT NULL,
  `cso_id` int(11) DEFAULT NULL,
  `cso_name` varchar(150) NOT NULL DEFAULT 'Chief Security Officer',
  `oic_id` int(11) DEFAULT NULL,
  `oic_name` varchar(150) NOT NULL,
  `oic_email` varchar(150) DEFAULT NULL,
  `oic_sector` varchar(150) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `priority` varchar(50) NOT NULL DEFAULT 'Routine',
  `details` text NOT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `directive_code` (`directive_code`),
  KEY `oic_id` (`oic_id`),
  KEY `oic_email` (`oic_email`),
  KEY `status` (`status`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cso_directives`
--

LOCK TABLES `cso_directives` WRITE;
/*!40000 ALTER TABLE `cso_directives` DISABLE KEYS */;
INSERT INTO `cso_directives` VALUES (1,'DIR-2026-041',NULL,'Susantha Gamage (CSO)',21,'Sasanka Gamage','sasanka@gmail.com','Main Gate Complex','Heightened Patrols during Convocation Week','High','Increase JSO presence near UCSC Auditorium & Block A between 08:00 and 18:00.','Active','2026-11-03 10:36:24','2026-11-05 15:06:24'),(2,'DIR-2026-038',NULL,'Susantha Gamage (CSO)',21,'Sasanka Gamage','sasanka@gmail.com','Main Gate Complex','Lab Access Control Audit','Routine','Verify late-night sign-in logs and key returns for post-graduate computer labs.','Active','2026-10-31 10:36:24','2026-11-05 15:06:24'),(3,'DIR-2026-022',NULL,'Susantha Gamage (CSO)',21,'Sasanka Gamage','sasanka@gmail.com','Main Gate Complex','CCTV Coverage Check - Ground Floor','Routine','Submit blind-spot report for UCSC entrance gates and perimeter fencing.','Completed','2026-10-22 10:36:24','2026-11-05 15:06:24'),(4,'DIR-2026-624',2,'Susantha Gamage (CSO)',21,'Sasanka Gamage','sasanka@gmail.com','Main Gate Complex','Emergency Perimeter Check','Urgent','Inspect South Gate perimeter fence immediately following weather alert.','Active','2026-11-05 15:27:09','2026-11-05 15:27:09'),(5,'DIR-2026-565',2,'Susantha Gamage (CSO)',21,'Sasanka Gamage','sasanka@gmail.com','Main Gate Complex','Real-Time Convocation Deployment','High','Deploy extra JSO guards at Senate Building and verify visitor clearances.','Active','2026-11-05 15:35:31','2026-11-05 15:35:31');
/*!40000 ALTER TABLE `cso_directives` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `csos`
--

DROP TABLE IF EXISTS `csos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `csos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fname` varchar(100) NOT NULL,
  `lname` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `badge_id` varchar(50) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `office_location` varchar(150) DEFAULT NULL,
  `status` varchar(20) DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_picture` varchar(255) DEFAULT NULL,
  `assigned_sector` varchar(150) DEFAULT 'Main Command Center & All Sectors',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `csos`
--

LOCK TABLES `csos` WRITE;
/*!40000 ALTER TABLE `csos` DISABLE KEYS */;
INSERT INTO `csos` VALUES (2,'Susantha','Gamage','tharinduwageesha@gmail.com','198512345678','tharinduwageesha@gmail.com','$2y$10$URuDAp3WICMvjs3j2djFAuKNKI0ja28qli1qjxlPCAzuNncjElhtC',NULL,'+94 71 458 9920',NULL,'Active','2026-09-20 17:24:26','/Uniguard/uploads/profiles/avatar_cso_2_1793887684_b21c3bd8.png','Main Command Center & All Sectors'),(8,'Shashik','Uthsara','shashik@gmail.com','198612345678','shashik@gmail.com','$2y$10$r5XKyPebOfhe0lfb0aCL0OMEuNbHZGZR3AWPrqXLQonVsKZnRetUG',NULL,NULL,NULL,'Active','2026-09-27 16:33:57',NULL,'Main Command Center & All Sectors');
/*!40000 ALTER TABLE `csos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `events`
--

DROP TABLE IF EXISTS `events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `events` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ref_no` varchar(50) DEFAULT NULL,
  `event_name` varchar(255) NOT NULL,
  `organizer` varchar(255) NOT NULL,
  `event_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time DEFAULT NULL,
  `venue` varchar(255) NOT NULL,
  `expected_attendees` int(11) DEFAULT 0,
  `contact_number` varchar(50) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` varchar(50) DEFAULT 'upcoming',
  `created_at` datetime DEFAULT current_timestamp(),
  `assigned_oic` varchar(150) DEFAULT NULL,
  `cso_remarks` text DEFAULT NULL,
  `cso_forwarded_at` datetime DEFAULT NULL,
  `assigned_jsos` text DEFAULT NULL,
  `oic_instructions` text DEFAULT NULL,
  `jso_assigned_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `events`
--

LOCK TABLES `events` WRITE;
/*!40000 ALTER TABLE `events` DISABLE KEYS */;
INSERT INTO `events` VALUES (25,'EVT-824','Reid Handawa','ucsc','2026-11-20','18:10:00','21:10:00','NAT',600,'0759011417','Sample','Officers Deployed','2026-11-14 15:11:12','Gunarathna Abaya (Main Gate Complex)','1234','2026-11-14 15:17:16','[{\"id\":\"13\",\"badge_id\":\"JSO-112\",\"name\":\"Ratnapala Perera\",\"sector\":\"Main Gate Complex\"}]','1234','2026-11-14 15:18:47');
/*!40000 ALTER TABLE `events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `faq_categories`
--

DROP TABLE IF EXISTS `faq_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `faq_categories` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `faq_categories`
--

LOCK TABLES `faq_categories` WRITE;
/*!40000 ALTER TABLE `faq_categories` DISABLE KEYS */;
INSERT INTO `faq_categories` VALUES (1,'Registration','Questions related to visitor and staff registration.','2026-09-21 19:21:01'),(2,'Visitor Pass','Information regarding visitor access passes and gate scanning.','2026-09-21 19:21:01'),(3,'Approval Status','Inquiries regarding host approvals and clearance.','2026-09-21 19:21:01'),(4,'Account/Login','Troubleshooting user account and portal login issues.','2026-09-21 19:21:01'),(5,'Technical Issues','Reporting technical glitches and portal support.','2026-09-21 19:21:01'),(6,'General','General security information and campus rules.','2026-09-21 19:21:01'),(7,'Music','Music','2026-09-24 07:32:59');
/*!40000 ALTER TABLE `faq_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `faqs`
--

DROP TABLE IF EXISTS `faqs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `faqs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `category_id` int(11) DEFAULT NULL,
  `category_name` varchar(100) NOT NULL,
  `question` text NOT NULL,
  `answer` text NOT NULL,
  `status` varchar(20) DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `faqs`
--

LOCK TABLES `faqs` WRITE;
/*!40000 ALTER TABLE `faqs` DISABLE KEYS */;
INSERT INTO `faqs` VALUES (1,NULL,'Registration','How do I register as a visitor?','You can register by completing the visitor registration form on the UniGuard visitor portal.','Active','2026-09-21 19:21:01','2026-09-21 19:21:01'),(2,NULL,'Visitor Pass','Where can I view my visitor pass?','Your approved visitor pass with QR code can be viewed in your visitor dashboard.','Active','2026-09-21 19:21:01','2026-09-21 19:21:01'),(3,NULL,'Approval Status','How long does host approval take?','Visitor approvals are reviewed by Officers in Charge (OIC) within 1-2 hours of submission.','Active','2026-09-21 19:21:01','2026-09-21 19:21:01'),(4,NULL,'Account/Login','What if I forget my password?','Contact the UniGuard Help Centre or click on Support on the login page to reset credentials.','Active','2026-09-21 19:21:01','2026-09-21 19:21:01'),(5,NULL,'General','What are the campus security rules?','All visitors must present valid photo identification and their approved pass at campus gates.','Active','2026-09-21 19:21:01','2026-09-21 19:21:01');
/*!40000 ALTER TABLE `faqs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gate_logs`
--

DROP TABLE IF EXISTS `gate_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `gate_logs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `gate_name` varchar(100) NOT NULL DEFAULT 'Gate 01 - Main Entrance',
  `verification_type` varchar(50) NOT NULL DEFAULT 'VEHICLE',
  `identifier` varchar(100) NOT NULL,
  `person_name` varchar(150) DEFAULT NULL,
  `movement_type` enum('ENTRY','EXIT','VERIFICATION') NOT NULL DEFAULT 'ENTRY',
  `status` varchar(50) NOT NULL DEFAULT 'Authorized',
  `jso_id` int(11) DEFAULT NULL,
  `jso_badge` varchar(50) DEFAULT NULL,
  `jso_name` varchar(150) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `created_at` (`created_at`),
  KEY `jso_id` (`jso_id`),
  KEY `verification_type` (`verification_type`)
) ENGINE=InnoDB AUTO_INCREMENT=39 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gate_logs`
--

LOCK TABLES `gate_logs` WRITE;
/*!40000 ALTER TABLE `gate_logs` DISABLE KEYS */;
INSERT INTO `gate_logs` VALUES (1,'Gate 01 - Main Entrance','VEHICLE','WP CAD-1092','Dr. A. Pathirana (Staff)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 01:15:00'),(2,'Gate 01 - Main Entrance','STAFF','STF-402','Prof. S.K. Jayawardena','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 01:45:00'),(3,'Gate 01 - Main Entrance','STUDENT','STU-220045A','Kamal Gunawardena','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 02:20:00'),(4,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','T.W Abeysekera (Car)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 03:00:00'),(5,'Gate 01 - Main Entrance','VISITOR','VP-2026-0011','Gihan Edussooriya','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 03:45:00'),(6,'Gate 01 - Main Entrance','VEHICLE','WP CAB-2451','Prof. K. Samarasinghe (Car)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 04:15:00'),(7,'Gate 01 - Main Entrance','VEHICLE','NC ND-8832','UCSC Official Van','EXIT','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 04:50:00'),(8,'Gate 01 - Main Entrance','VISITOR','VP-2026-0015','Havindu Dinasara','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 05:40:00'),(9,'Gate 01 - Main Entrance','VEHICLE','WP CAD-5540','Prof. S.K. Jayawardena (SUV)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 06:10:00'),(10,'Gate 01 - Main Entrance','STUDENT','STU-220045A','Kamal Gunawardena','EXIT','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 06:45:00'),(11,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','T.W Abeysekera (Car)','EXIT','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 07:05:00'),(12,'Gate 02 - Science Faculty Gate','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle) - General Pass','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 10:20:11'),(13,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle) - General Pass','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 10:37:37'),(14,'Gate 04 - UCSC Gate','STUDENT','STU-220045A','Kamal Gunawardena (STUDENT)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 10:43:05'),(15,'Gate 01 - Main Entrance','STAFF','STF-102','Dr. Nishantha Wickramasinghe (Staff ID: STF-102)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 01:00:00'),(16,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle) - General Pass','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 10:49:11'),(17,'Gate 02 - Science Faculty Gate','VEHICLE','WP CAB-8812','Dr. C. Hettiarachchi (Science Faculty Dean)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-19 08:50:00'),(18,'Gate 01 - Main Entrance','VEHICLE','WP CAB-8812','Dr. C. Hettiarachchi (Science Faculty Dean)','EXIT','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-19 13:15:00'),(19,'Gate 03 - Arts Block Gate','STUDENT','STU-2023-8810','Nadeesha Senaratne (Arts Faculty)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-18 02:40:00'),(20,'Gate 01 - Main Entrance','VISITOR','VP-2026-0008','P.K. Dissanayake (Auditor General Dept)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-18 05:00:00'),(21,'Gate 04 - UCSC Gate','STAFF','STF-301','K.A. Wijesinghe (Network Engineer)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-17 02:15:00'),(22,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-16 03:30:00'),(23,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle) - General Pass','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 11:00:54'),(24,'Gate 01','VEHICLE','WP CAB-8812','Dr. C. Hettiarachchi','ENTRY','Authorized',NULL,NULL,'Security Officer','2026-11-20 11:11:37'),(25,'Gate 01','VEHICLE','WP CAB-8812','Dr. C. Hettiarachchi','EXIT','Authorized',NULL,NULL,'Security Officer','2026-11-20 11:11:37'),(26,'Gate 01 - Main Entrance','STAFF','STF-402','Prof. S.K. Jayawardena (STAFF)','EXIT','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 11:13:26'),(27,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle) - General Pass','EXIT','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 11:23:07'),(28,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle) - General Pass','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 18:13:37'),(29,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle) - General Pass','EXIT','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 18:32:34'),(30,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle) - General Pass','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-20 18:57:35'),(31,'Gate 01 - Main Entrance','VISITOR','VP-2026-0020','Eng. Ruwan Jayasuriya (IT Department)','ENTRY','Authorized',NULL,NULL,'Security Officer','2026-11-21 19:12:14'),(32,'Gate 01 - Main Entrance','VISITOR','VP-2026-0020','Eng. Ruwan Jayasuriya (IT Department)','EXIT','Authorized',NULL,NULL,'Security Officer','2026-11-21 19:12:14'),(33,'Gate 01 - Main Entrance','VISITOR','VP-2026-0005','Prasanga Dulani (UCSC)','ENTRY','Authorized',27,'OIC-290','Gunarathna Abaya','2026-11-24 03:36:51'),(34,'Gate 01 - Main Entrance','VISITOR','VP-2026-0005','Prasanga Dulani (UCSC)','EXIT','Authorized',27,'OIC-290','Gunarathna Abaya','2026-11-24 03:38:22'),(35,'Gate 01 - Main Entrance','STAFF','STF-402','Prof. S.K. Jayawardena (STAFF)','ENTRY','Authorized',27,'OIC-290','Gunarathna Abaya','2026-11-24 03:46:56'),(36,'Gate 01 - Main Entrance','VEHICLE','CP BD-9821','Tharindu Wageesha (Motorcycle) - General Pass','EXIT','Authorized',27,'OIC-290','Gunarathna Abaya','2026-11-24 10:27:15'),(37,'Gate 01 - Main Entrance','STUDENT','2023/IS/045','Dilani Silva (STUDENT)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-24 15:49:52'),(38,'Gate 01 - Main Entrance','STAFF','STF-UOC-042','Dr. Anura Gunawardena (STAFF)','ENTRY','Authorized',13,'JSO-112','Ratnapala Perera','2026-11-24 15:50:41');
/*!40000 ALTER TABLE `gate_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `incidents`
--

DROP TABLE IF EXISTS `incidents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `incidents` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `code` varchar(50) NOT NULL,
  `type` varchar(150) NOT NULL,
  `category` varchar(50) DEFAULT 'Security',
  `sector` varchar(100) DEFAULT NULL,
  `location` varchar(150) DEFAULT NULL,
  `severity` varchar(50) DEFAULT 'Critical',
  `status` varchar(50) DEFAULT 'Pending Action',
  `review_status` varchar(50) DEFAULT 'Pending Review',
  `escalated_to_cso` tinyint(1) DEFAULT 0,
  `assigned_oic` varchar(100) DEFAULT NULL,
  `reporting_jso` varchar(100) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `evidence` text DEFAULT NULL,
  `directives` text DEFAULT NULL,
  `oic_remarks` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `incidents`
--

LOCK TABLES `incidents` WRITE;
/*!40000 ALTER TABLE `incidents` DISABLE KEYS */;
INSERT INTO `incidents` VALUES (15,'INC-2026-068','Gymnasium Equipment Damage','Property','Sports Complex','Indoor Gymnasium','Normal','Resolved','Reviewed',0,'A.B. Perera','M. Fernando','Weights rack cable snapped due to improper usage. Maintenance scheduled and cleared.',NULL,NULL,NULL,'2026-08-25 15:20:00','2026-11-20 08:54:09');
/*!40000 ALTER TABLE `incidents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jsos`
--

DROP TABLE IF EXISTS `jsos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `jsos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fname` varchar(100) NOT NULL,
  `lname` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `badge_id` varchar(50) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `assigned_sector` varchar(150) DEFAULT NULL,
  `supervisor_oic` varchar(150) DEFAULT NULL,
  `status` varchar(20) DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_picture` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jsos`
--

LOCK TABLES `jsos` WRITE;
/*!40000 ALTER TABLE `jsos` DISABLE KEYS */;
INSERT INTO `jsos` VALUES (8,'M. Fernando','','fernando@gmail.com','199212345678','fernando@gmail.com','$2y$10$qi.ZqUfYorJ1JNsopNQAV.r4DLKuxmk12ryl7xJlqhChTQGXp0qSG','JSO-104','0772345678','UCSC Sector & Computer Labs',NULL,'Active','2026-09-21 19:29:29',NULL),(13,'Ratnapala','Perera','rathne@gmail.com','20032321232','rathne@gmail.com','$2y$10$ow/AxMiEDEIJyzq6Iu1fZeaPHO0tZe6I2tqmtlKMhykYOFHh3WT4e','JSO-112','0744454878','UCSC Sector & Computer Labs',NULL,'Active','2026-11-05 14:49:37',NULL);
/*!40000 ALTER TABLE `jsos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `oics`
--

DROP TABLE IF EXISTS `oics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `oics` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fname` varchar(100) NOT NULL,
  `lname` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `badge_id` varchar(50) DEFAULT NULL,
  `assigned_sector` varchar(150) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `shift_schedule` varchar(100) DEFAULT NULL,
  `reporting_cso` varchar(150) DEFAULT NULL,
  `status` varchar(20) DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_picture` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `oics`
--

LOCK TABLES `oics` WRITE;
/*!40000 ALTER TABLE `oics` DISABLE KEYS */;
INSERT INTO `oics` VALUES (21,'Sasanka','Gamage','sasanka@gmail.com','198812345678','sasanka@gmail.com','$2y$10$w8ma0DpEFm6jDbKWczUuYeJBZ7YD9AQfCEcS3Se6/bKXw1gu74Rhe','OIC-1012','Main Gate Complex','0759011417',NULL,NULL,'Active','2026-09-27 17:01:16',NULL),(22,'K.L','Ranasinghe','rane@gmail.com','198912345678','rane@gmail.com','$2y$10$YRto8w2rLP13lfkXosIT.OSiLdmMw2hY2p8wQOOU4XC3IpQeuGNUq','OIC-2020','Main Gate Complex','0759011417',NULL,NULL,'Active','2026-09-27 17:09:39',NULL),(27,'Gunarathna','Abaya','gune@gmail.com','12345678','gune@gmail.com','$2y$10$MSxEyrLr7rskFkqCjUEoOeF9rIY6pzH/egSTthtRnaHi1giBghuGK','OIC-290','Main Gate Complex','0754445478',NULL,NULL,'Active','2026-11-05 14:47:28',NULL);
/*!40000 ALTER TABLE `oics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_resets`
--

DROP TABLE IF EXISTS `password_resets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `password_resets` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `role` varchar(50) NOT NULL,
  `email` varchar(150) NOT NULL,
  `otp_code` varchar(6) DEFAULT NULL,
  `token` varchar(100) NOT NULL,
  `is_verified` tinyint(1) NOT NULL DEFAULT 0,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `token` (`token`),
  KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_resets`
--

LOCK TABLES `password_resets` WRITE;
/*!40000 ALTER TABLE `password_resets` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_resets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reports`
--

DROP TABLE IF EXISTS `reports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reports` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `code` varchar(50) NOT NULL,
  `title` varchar(255) NOT NULL,
  `report_scope` varchar(50) DEFAULT 'department',
  `frequency` varchar(30) DEFAULT 'Monthly',
  `period` varchar(100) DEFAULT NULL,
  `dept` varchar(100) DEFAULT NULL,
  `oic_name` varchar(100) DEFAULT NULL,
  `submitted_by_role` varchar(50) DEFAULT 'oic',
  `submitted_by_name` varchar(150) DEFAULT NULL,
  `recipient` varchar(150) DEFAULT 'Chief Security Officer',
  `report_date` date DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Received',
  `summary` text DEFAULT NULL,
  `generated_type` varchar(50) DEFAULT 'uploaded_pdf',
  `file_name` varchar(255) DEFAULT NULL,
  `file_url` varchar(255) DEFAULT NULL,
  `stats_data` longtext DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reports`
--

LOCK TABLES `reports` WRITE;
/*!40000 ALTER TABLE `reports` DISABLE KEYS */;
INSERT INTO `reports` VALUES (14,'REP-OIC-2026-7109','Main Gate Complex - Annual Security Comprehensive Audit (2026)','department','Annually','Calendar Year 2026','Main Gate Complex','Gunarathna Abaya','oic','Gunarathna Abaya','Chief Security Officer','2026-11-14','Submitted to CSO','12','system_generated','Main_Gate_Complex_-_Annual_Security_Comprehensive_Audit__2026_.pdf','/Uniguard/uploads/reports/SYS_REP_Main_Gate_Complex_-_Annual_Security_Comprehensive_Audit__2026__20261114_145022.pdf','{\"scope\":\"department\",\"department\":\"Main Gate Complex\",\"frequency\":\"Annually\",\"start_date\":\"2026-01-01\",\"end_date\":\"2026-12-31\",\"generated_at\":\"2026-11-14 14:50:12\",\"incidents\":{\"total\":0,\"critical\":0,\"normal\":0,\"low\":0,\"resolved\":0,\"under_investigation\":0,\"pending\":0,\"by_category\":[]},\"events\":{\"total\":1,\"active\":1,\"completed\":0,\"attendees\":600},\"visitors\":{\"total\":2,\"pass_issued\":2,\"approved\":0,\"pending\":0,\"rejected\":0},\"tasks\":{\"total\":2,\"completed\":2,\"in_progress\":0}}','2026-11-14 19:20:22'),(15,'REP-SUM-2026-2427','University-Wide Monthly Security Summary (November 2026)','summary','Monthly','November 2026','All University Sectors','Chief Security Officer','cso','Chief Security Officer (CSO)','University Management','2026-11-14','Sent to University Management','1234','system_generated','University-Wide_Monthly_Security_Summary__November_2026_.pdf','/Uniguard/uploads/reports/SYS_REP_University-Wide_Monthly_Security_Summary__November_2026__20261114_145101.pdf','{\"scope\":\"summary\",\"department\":\"All University Sectors\",\"frequency\":\"Monthly\",\"start_date\":\"2026-11-01\",\"end_date\":\"2026-11-30\",\"generated_at\":\"2026-11-14 14:50:57\",\"incidents\":{\"total\":24,\"critical\":14,\"normal\":5,\"low\":5,\"resolved\":16,\"under_investigation\":0,\"pending\":8,\"by_category\":{\"Security\":15,\"Property\":5,\"Vehicle\":4}},\"events\":{\"total\":1,\"active\":1,\"completed\":0,\"attendees\":600},\"visitors\":{\"total\":2,\"pass_issued\":2,\"approved\":0,\"pending\":0,\"rejected\":0},\"tasks\":{\"total\":5,\"completed\":5,\"in_progress\":0}}','2026-11-14 19:21:01'),(16,'REP-SUM-2026-5348','University-Wide Monthly Security Summary (November 2026)','summary','Monthly','November 2026','All University Sectors','Officer In Charge','cso','Chief Security Officer (CSO)','University Management','2026-11-14','Sent to University Management','1234','uploaded_pdf','Copy of Reid Handawa \'26 - Sponsorship Proposal (3).pdf','/Uniguard/uploads/reports/REP_20261114_151935_671.pdf',NULL,'2026-11-14 19:49:35');
/*!40000 ALTER TABLE `reports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staff`
--

DROP TABLE IF EXISTS `staff`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `staff` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fname` varchar(100) NOT NULL,
  `lname` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `employee_id` varchar(50) DEFAULT NULL,
  `faculty` varchar(150) DEFAULT NULL,
  `department` varchar(150) DEFAULT NULL,
  `designation` varchar(100) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `status` varchar(20) DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_picture` mediumtext DEFAULT NULL,
  `dob` date DEFAULT NULL,
  `gender` varchar(20) DEFAULT NULL,
  `employee_type` varchar(100) DEFAULT NULL,
  `joining_date` date DEFAULT NULL,
  `employment_status` varchar(50) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `district` varchar(100) DEFAULT NULL,
  `emergency_name` varchar(150) DEFAULT NULL,
  `emergency_relation` varchar(100) DEFAULT NULL,
  `emergency_phone` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staff`
--

LOCK TABLES `staff` WRITE;
/*!40000 ALTER TABLE `staff` DISABLE KEYS */;
INSERT INTO `staff` VALUES (10,'Dr. Anura','Gunawardena','anura.g@sci.cmb.ac.lk','198544556677','anura.g@sci.cmb.ac.lk','$2y$10$GzQ9GgKPaPl8NpLwNnkrd.VWKP/emiNlC3qdsihg8/janR.XMNss6','STF-UOC-042','Faculty of Science','Department of Physics','Senior Lecturer','0779876543','Active','2026-11-24 05:23:14','/Uniguard/uploads/profiles/avatar_staff_10_1795534074_03793ef1.png',NULL,'','Academic','2015-08-01','Permanent','','Nugegoda','','','',''),(11,'Prof. Sunethra','Wijesinghe','sunethra.w@arts.cmb.ac.lk','198899887766','sunethra.w@arts.cmb.ac.lk','$2y$10$Is7YPeNUawNngk7/LrNzI.jqM6lCmxqbRmNeu905.dj3Pmz9PhP7O','STF-UOC-043','Faculty of Arts','Department of Sociology','Professor','0719876543','Active','2026-11-24 05:23:14',NULL,NULL,'','Academic',NULL,'Permanent','','','','','',''),(12,'Duminda','Jayasekara','duminda.j@admin.cmb.ac.lk','199211223344','duminda.j@admin.cmb.ac.lk','$2y$10$Is7YPeNUawNngk7/LrNzI.jqM6lCmxqbRmNeu905.dj3Pmz9PhP7O','STF-UOC-044','Administration','General Administration','Assistant Registrar','0751234567','Active','2026-11-24 05:23:14',NULL,NULL,'','Administrative',NULL,'Permanent','','','','','','');
/*!40000 ALTER TABLE `staff` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `students`
--

DROP TABLE IF EXISTS `students`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `students` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fname` varchar(100) NOT NULL,
  `lname` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `index_number` varchar(50) DEFAULT NULL,
  `faculty` varchar(150) DEFAULT NULL,
  `department` varchar(150) DEFAULT NULL,
  `academic_year` varchar(50) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `status` varchar(20) DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_picture` mediumtext DEFAULT NULL,
  `dob` date DEFAULT NULL,
  `gender` varchar(20) DEFAULT NULL,
  `programme` varchar(150) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `district` varchar(100) DEFAULT NULL,
  `emergency_name` varchar(150) DEFAULT NULL,
  `emergency_relation` varchar(100) DEFAULT NULL,
  `emergency_phone` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `students`
--

LOCK TABLES `students` WRITE;
/*!40000 ALTER TABLE `students` DISABLE KEYS */;
INSERT INTO `students` VALUES (8,'Gihan','Bandara','gihan@gmail.com','','gihan@gmail.com','$2y$10$Rb5e1MKsjhYFjWBtj3LLAOuTf439waPYDQKOWh2dB3RUyhaG.F02K','','','',NULL,'','Active','2026-11-20 18:19:23','/Uniguard/uploads/profiles/avatar_student_8_1795531398_97f46016.png',NULL,NULL,'','',NULL,NULL,'','',''),(9,'Kavindu','Malshan','kavindu.malshan@students.cmb.ac.lk','200212345678','kavindu.malshan@students.cmb.ac.lk','$2y$10$GH9cRlQR8EPMJ0uTGFtBkO73kZUwY/V/mkZglgTkRm6q4TqrjTEhW','2022/CS/099','Faculty of Science','Department of Statistics','2nd Year','0771234567','Active','2026-11-24 05:23:14','/Uniguard/uploads/profiles/avatar_student_9_1795532182_64fe389e.jpg','2002-05-14','Male','B.Sc. in Computer Science','','Colombo','Colombo','','',''),(10,'Nadeesha','Perera','nadeesha.p@students.cmb.ac.lk','200222334455','nadeesha.p@students.cmb.ac.lk','$2y$10$EGL8oz5dn9quW2bmcduWQem6wCkqgaiaDwwno5Bh62q1KIvMfCTVu','2022/CS/101','Faculty of Science','Department of Chemistry','1st Year','0712345678','Active','2026-11-24 05:23:14',NULL,NULL,'','B.Sc. (General)','','','','','',''),(11,'Sahan','Silva','sahan.s@students.cmb.ac.lk','200233445566','sahan.s@students.cmb.ac.lk','$2y$10$EGL8oz5dn9quW2bmcduWQem6wCkqgaiaDwwno5Bh62q1KIvMfCTVu','2022/CS/102','Faculty of Arts','Bsc in Education','3rd Year','0761234567','Active','2026-11-24 05:23:14',NULL,NULL,'','B.A. in Economics','','','','','',''),(13,'Dilani','Silva','dilani.s@stu.cmb.ac.lk','200356789012','dilani.s@stu.cmb.ac.lk','$2y$10$9MytXjl1PxZKRipBgZZvs.UwUeWGUjd.6qWh3yq7QOlGD18M36E2i','2023/IS/045','UCSC','Information Systems','2nd Year','0719876543','Active','2026-11-24 10:19:45',NULL,NULL,'Female','','45 Galle Road','Moratuwa','Colombo','','Father','0779876543');
/*!40000 ALTER TABLE `students` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_agent`
--

DROP TABLE IF EXISTS `support_agent`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `support_agent` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fname` varchar(100) NOT NULL,
  `lname` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(50) NOT NULL DEFAULT 'User',
  `status` varchar(20) NOT NULL DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_agent`
--

LOCK TABLES `support_agent` WRITE;
/*!40000 ALTER TABLE `support_agent` DISABLE KEYS */;
INSERT INTO `support_agent` VALUES (2,'Fathima','Amna','support@uniguard.lk','199512345678','support@uniguard.lk','$2y$10$pj625sxR97GFdKZ8jqUnL.Gz/l4RfLnHPshx22XPLLjyFnPYzb9pa','Support Agent','Active','2026-09-21 19:21:01');
/*!40000 ALTER TABLE `support_agent` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_tickets`
--

DROP TABLE IF EXISTS `support_tickets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `support_tickets` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ticket_number` varchar(50) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `sender_name` varchar(150) NOT NULL,
  `sender_email` varchar(150) NOT NULL,
  `category` varchar(100) NOT NULL,
  `subject` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `priority` varchar(20) DEFAULT 'Normal',
  `status` varchar(50) DEFAULT 'Pending',
  `response` text DEFAULT NULL,
  `escalated_to` varchar(50) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `ticket_number` (`ticket_number`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_tickets`
--

LOCK TABLES `support_tickets` WRITE;
/*!40000 ALTER TABLE `support_tickets` DISABLE KEYS */;
INSERT INTO `support_tickets` VALUES (1,'TICK-1001',NULL,'Amal Perera','amal@gmail.com','Approval Status','Approval request not showing','I registered yesterday for visitor entry but cannot see my request status.','Normal','Pending',NULL,NULL,'2026-09-21 19:21:01','2026-09-21 19:21:01'),(2,'TICK-1002',NULL,'Nimal Silva','nimal@gmail.com','Account/Login','Login problem on student portal','I cannot login to my student account using my email.','High','Resolved','Your account credentials have been verified. Please try logging in again.',NULL,'2026-09-21 19:21:01','2026-09-21 19:21:01'),(3,'TICK-1003',NULL,'Ahamed Rizwan','ahamed@gmail.com','Visitor Pass','Visitor pass barcode generation failed','I completed registration but pass barcode fails to load on phone.','Normal','In Progress','We are currently reviewing your visitor pass record.',NULL,'2026-09-21 19:21:01','2026-09-21 19:21:01');
/*!40000 ALTER TABLE `support_tickets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tasks`
--

DROP TABLE IF EXISTS `tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `tasks` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `task_code` varchar(50) NOT NULL,
  `jso_id` int(11) DEFAULT NULL,
  `jso_badge` varchar(50) DEFAULT NULL,
  `jso_name` varchar(150) NOT NULL,
  `oic_name` varchar(150) DEFAULT 'OIC Somendra',
  `title` varchar(255) NOT NULL,
  `sector` varchar(150) NOT NULL,
  `priority` varchar(50) DEFAULT 'Normal',
  `deadline` varchar(50) NOT NULL,
  `instructions` text DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `task_code` (`task_code`)
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tasks`
--

LOCK TABLES `tasks` WRITE;
/*!40000 ALTER TABLE `tasks` DISABLE KEYS */;
INSERT INTO `tasks` VALUES (7,'TSK-EVT-3032',13,'JSO-112','Ratnapala Perera','Gunarathna Abaya','Event Security: Reid Handawa','NAT','High','2026-11-20 18:10:00','EVENT SECURITY DUTY DIRECTIVE\nEvent: Reid Handawa (EVT-824)\nVenue / Location: NAT\nSchedule: 2026-11-20 from 18:10:00 to 21:10:00\nExpected Attendance: 600\nOrganizing Dept: ucsc\nEmergency Contact: 0759011417\nAdmin Notes: Sample\n\nOIC SPECIAL DIRECTIVES:\n1234','Completed','2026-11-14 09:48:47','2026-11-14 09:51:15'),(14,'TSK-5106',8,'JSO-104','M. Fernando','Sasanka Gamage','Incident Monitoring - Network Rack Checkpoint','UCSC Sector & Computer Labs','Medium','11:30 AM','Ensure all server rack cages remain locked and report anomalies.','Completed','2026-11-20 03:00:00','2026-11-20 03:00:00');
/*!40000 ALTER TABLE `tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `university_management`
--

DROP TABLE IF EXISTS `university_management`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `university_management` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fname` varchar(100) NOT NULL,
  `lname` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `designation` varchar(100) DEFAULT NULL,
  `department` varchar(150) DEFAULT NULL,
  `office_phone` varchar(30) DEFAULT NULL,
  `status` varchar(20) DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_picture` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `university_management`
--

LOCK TABLES `university_management` WRITE;
/*!40000 ALTER TABLE `university_management` DISABLE KEYS */;
INSERT INTO `university_management` VALUES (2,'Amasha','Weerasooriya','amasha@gmail.com','199112345678','amasha@gmail.com','$2y$10$GEfRLgwNwEMEC40pcXbAC.E3MJD6ZFr9NeVVGY6JP24M5Z9YlXb9y','Management Officer','Registrar\'s Office, University of Colombo','0744875784','Active','2026-09-20 17:23:11','/Uniguard/uploads/profiles/avatar_universitymanagement_2_1795515881_ed6345bf.jpeg');
/*!40000 ALTER TABLE `university_management` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary table structure for view `users`
--

DROP TABLE IF EXISTS `users`;
/*!50001 DROP VIEW IF EXISTS `users`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `users` AS SELECT
 1 AS `id`,
  1 AS `fname`,
  1 AS `lname`,
  1 AS `email`,
  1 AS `username`,
  1 AS `password`,
  1 AS `role`,
  1 AS `status`,
  1 AS `created_at` */;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `vehicle_passes`
--

DROP TABLE IF EXISTS `vehicle_passes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `vehicle_passes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pass_code` varchar(50) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `requester_name` varchar(150) NOT NULL,
  `requester_role` enum('student','staff','visitor') NOT NULL DEFAULT 'student',
  `requester_email` varchar(150) DEFAULT NULL,
  `requester_phone` varchar(50) DEFAULT NULL,
  `reg_staff_id` varchar(50) DEFAULT NULL,
  `vehicle_number` varchar(50) NOT NULL,
  `vehicle_type` varchar(50) NOT NULL,
  `purpose` varchar(255) DEFAULT NULL,
  `sector` varchar(150) DEFAULT NULL,
  `pass_type` varchar(50) NOT NULL DEFAULT 'standard',
  `barcode` varchar(100) NOT NULL,
  `status` enum('Pending','Approved','Rejected','Expired') NOT NULL DEFAULT 'Pending',
  `review_remarks` text DEFAULT NULL,
  `reviewed_by` varchar(150) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `issued_date` date DEFAULT NULL,
  `expire_date` date DEFAULT NULL,
  `night_start_time` datetime DEFAULT NULL,
  `night_end_time` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `pass_code` (`pass_code`),
  UNIQUE KEY `barcode` (`barcode`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_vehicle_number` (`vehicle_number`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicle_passes`
--

LOCK TABLES `vehicle_passes` WRITE;
/*!40000 ALTER TABLE `vehicle_passes` DISABLE KEYS */;
INSERT INTO `vehicle_passes` VALUES (2,'VP-2026-1F2740',NULL,'Tharindu Wageesha','student','tharinduwageesha@gmail.com','','','CP BD-9821','Motorcycle','Campus daily lectures',NULL,'standard','UGVP-26-1F2740','Approved','Approved by University Management','University Management','2026-11-15 23:32:26','2026-11-15','2027-11-15',NULL,NULL,'2026-11-15 18:02:20','2026-11-15 18:02:26'),(7,'VP-2026-9438A9',8,'Student','student','','','','CP CBB 1934','Car','Daily',NULL,'standard','UGVP-26-9438A9','Pending',NULL,NULL,NULL,'2026-11-20','2027-11-20',NULL,NULL,'2026-11-20 18:20:41','2026-11-20 18:20:41');
/*!40000 ALTER TABLE `vehicle_passes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `visitor_requests`
--

DROP TABLE IF EXISTS `visitor_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `visitor_requests` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ref_no` varchar(50) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `full_name` varchar(255) NOT NULL,
  `nic` varchar(50) NOT NULL,
  `contact_phone` varchar(50) NOT NULL,
  `email` varchar(150) NOT NULL,
  `purpose` varchar(100) NOT NULL,
  `department` varchar(150) NOT NULL,
  `visit_date` date NOT NULL,
  `visit_time` time NOT NULL,
  `vehicle_no` varchar(50) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Pending',
  `assigned_oic` varchar(150) DEFAULT NULL,
  `cso_remarks` text DEFAULT NULL,
  `forwarded_at` datetime DEFAULT NULL,
  `pass_issued_at` datetime DEFAULT NULL,
  `issued_by_oic` varchar(150) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `visitor_requests`
--

LOCK TABLES `visitor_requests` WRITE;
/*!40000 ALTER TABLE `visitor_requests` DISABLE KEYS */;
INSERT INTO `visitor_requests` VALUES (38,'VR-2026-2736',1,'Nadeesha Fonseka','966678901V','0771234567','nadeesha.f@gmail.com','Laboratory Visit','Chemistry Dept','2026-10-15','10:00:00','WP CAD-1234','Scheduled visit','Pass Issued','Gunarathna Abaya (Main Gate Complex)',NULL,NULL,'2026-10-15 11:00:00','OIC Gunathilake','2026-10-13 11:30:00'),(39,'VR-2026-3861',1,'Sanjaya Mendis','937789012V','0771234567','sanjaya.m@gmail.com','Security Review','CSO Office','2026-10-22','10:00:00','WP CAD-1234','Scheduled visit','Pass Issued','Gunarathna Abaya (Main Gate Complex)',NULL,NULL,'2026-10-22 13:30:00','OIC Gunathilake','2026-10-20 14:00:00'),(40,'VR-2026-8087',1,'Ishara Rathnayake','978890123V','0771234567','ishara.r@gmail.com','Convocation Query','Senior Assistant Registrar','2026-10-29','10:00:00','WP CAD-1234','Scheduled visit','Pass Issued','Gunarathna Abaya (Main Gate Complex)',NULL,NULL,'2026-10-29 15:15:00','OIC Gunathilake','2026-10-27 16:00:00');
/*!40000 ALTER TABLE `visitor_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `visitors`
--

DROP TABLE IF EXISTS `visitors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `visitors` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fname` varchar(100) NOT NULL,
  `lname` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `nic_passport` varchar(50) DEFAULT NULL,
  `contact_phone` varchar(30) DEFAULT NULL,
  `vehicle_number` varchar(50) DEFAULT NULL,
  `organization` varchar(150) DEFAULT NULL,
  `status` varchar(20) DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_picture` mediumtext DEFAULT NULL,
  `address` text DEFAULT NULL,
  `emergency_name` varchar(150) DEFAULT NULL,
  `emergency_relation` varchar(50) DEFAULT NULL,
  `emergency_phone` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `visitors`
--

LOCK TABLES `visitors` WRITE;
/*!40000 ALTER TABLE `visitors` DISABLE KEYS */;
INSERT INTO `visitors` VALUES (3,'Yomal','Weerasinghe','yomal@gmail.com','199812345678','yomal@gmail.com','$2y$10$p5GtR9D4JnYPBsU9lOxuZ.9Bfa2y9edN77.7fVoNVrERM3OGyI5b6',NULL,NULL,NULL,NULL,'Active','2026-09-22 18:26:05',NULL,NULL,NULL,NULL,NULL),(5,'Pamuditha','','pamu@gmail.com','200424151455','pamu@gmail.com','$2y$10$6GB7xAndLzc2fRQfdBNIwu8XgxsNUqRlPzjMibYAy0W3.SDQZVqEC','200424151455','0744844757',NULL,NULL,'Active','2026-11-11 06:09:39','/Uniguard/uploads/profiles/avatar_visitor_5_1794469050_55c4ec25.png','Subadrarama Road , Nugegoda','P.D Alwis','other','0988121212'),(6,'Havindu','Dinasara','havindu@gmail.com','200424445487','havindu@gmail.com','$2y$10$SrfkBk2yMAzAIC.7OGhQ1.uLnfhgG.YFB8ecNuy3pbWKuJSoeKdlC','200424445487','0759011215',NULL,NULL,'Active','2026-11-13 12:46:17','/Uniguard/uploads/profiles/avatar_visitor_6_1794577845_2a1ad6e0.png','nugegoda para, Nugegoda','','',''),(7,'Prasanga','Dulani','prasangadulani@gmail.com',NULL,'prasangadulani@gmail.com','$2y$10$1tWQU4.YyoNPKRab1Q41F.KCdpzmbFg6Zy4hYm131bkNQXWa4UpQa',NULL,NULL,NULL,NULL,'Active','2026-11-24 03:28:48',NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `visitors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'uniguard'
--

--
-- Current Database: `uniguard`
--

USE `uniguard`;

--
-- Final view structure for view `users`
--

/*!50001 DROP VIEW IF EXISTS `users`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `users` AS select `support_agent`.`id` AS `id`,`support_agent`.`fname` AS `fname`,`support_agent`.`lname` AS `lname`,`support_agent`.`email` AS `email`,`support_agent`.`username` AS `username`,`support_agent`.`password` AS `password`,`support_agent`.`role` AS `role`,`support_agent`.`status` AS `status`,`support_agent`.`created_at` AS `created_at` from `support_agent` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-24 21:27:39
