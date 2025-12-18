package com.medicalstore.config;

import com.medicalstore.entity.Medicine;
import com.medicalstore.entity.Store;
import com.medicalstore.entity.User;
import com.medicalstore.enums.Role;
import com.medicalstore.enums.UnitType;
import com.medicalstore.repository.MedicineRepository;
import com.medicalstore.repository.StoreRepository;
import com.medicalstore.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final StoreRepository storeRepository;
    private final UserRepository userRepository;
    private final MedicineRepository medicineRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        // Only seed if no stores exist
        if (storeRepository.count() > 0) {
            log.info("Database already has data, skipping seed data initialization");
            return;
        }

        log.info("Initializing seed data...");

        // Create test store
        Store store = Store.builder()
                .name("City Medical Store")
                .address("123 Main Street, City Center, State - 123456")
                .gstNumber("GST123456789")
                .upiId("dtudu195-1@okicici")
                .receiverName("DakhinTudu")
                .phone("+91-9876543210")
                .email("info@citymedical.com")
                .primaryColor("#2563eb")
                .secondaryColor("#1e40af")
                .build();
        store = storeRepository.save(store);
        log.info("Created test store: {}", store.getName());

        // Create test users (password: password123)
        String passwordHash = passwordEncoder.encode("password123");
        
        User admin = User.builder()
                .store(store)
                .username("admin")
                .passwordHash(passwordHash)
                .role(Role.ADMIN)
                .active(true)
                .build();
        userRepository.save(admin);
        log.info("Created admin user: admin");

        User manager = User.builder()
                .store(store)
                .username("manager")
                .passwordHash(passwordHash)
                .role(Role.MANAGER)
                .active(true)
                .build();
        userRepository.save(manager);
        log.info("Created manager user: manager");

        User pharmacist = User.builder()
                .store(store)
                .username("pharmacist")
                .passwordHash(passwordHash)
                .role(Role.PHARMACIST)
                .active(true)
                .build();
        userRepository.save(pharmacist);
        log.info("Created pharmacist user: pharmacist");

        LocalDate today = LocalDate.now();

        // Normal stock medicines
        createMedicine(store, "1234567890123", "Paracetamol 500mg", "BATCH001", "ABC Pharmaceuticals",
                today.plusDays(180), today.minusDays(30), "MedSupply Co.", UnitType.TABLET, 500, new BigDecimal("2.50"), "A1-Shelf1");
        
        createMedicine(store, "1234567890124", "Ibuprofen 400mg", "BATCH002", "XYZ Pharma Ltd",
                today.plusDays(200), today.minusDays(20), "Health Distributors", UnitType.TABLET, 300, new BigDecimal("3.00"), "A1-Shelf2");
        
        createMedicine(store, "1234567890125", "Amoxicillin 250mg", "BATCH003", "MedCorp Industries",
                today.plusDays(150), today.minusDays(10), "Pharma Solutions", UnitType.STRIP, 100, new BigDecimal("45.00"), "B2-Shelf1");

        // Low stock medicines (< 5 units)
        createMedicine(store, "1234567890126", "Aspirin 75mg", "BATCH004", "CardioMed Inc",
                today.plusDays(120), today.minusDays(15), "Cardio Supplies", UnitType.TABLET, 3, new BigDecimal("1.50"), "A2-Shelf1");
        
        createMedicine(store, "1234567890127", "Cetirizine 10mg", "BATCH005", "AllergyCare Pharma",
                today.plusDays(100), today.minusDays(5), "Allergy Distributors", UnitType.TABLET, 2, new BigDecimal("2.00"), "B1-Shelf2");
        
        createMedicine(store, "1234567890128", "Omeprazole 20mg", "BATCH006", "Digestive Health Ltd",
                today.plusDays(90), today.minusDays(25), "Digestive Supplies", UnitType.TABLET, 4, new BigDecimal("5.00"), "C1-Shelf1");

        // Expiring soon medicines (within 30 days)
        createMedicine(store, "1234567890129", "Vitamin D3 1000IU", "BATCH007", "NutriVita Corp",
                today.plusDays(15), today.minusDays(60), "Nutrition Supplies", UnitType.TABLET, 50, new BigDecimal("3.50"), "D1-Shelf1");
        
        createMedicine(store, "1234567890130", "Calcium Carbonate 500mg", "BATCH008", "BoneHealth Pharma",
                today.plusDays(25), today.minusDays(50), "Bone Supplies", UnitType.TABLET, 75, new BigDecimal("4.00"), "D1-Shelf2");
        
        createMedicine(store, "1234567890131", "Metformin 500mg", "BATCH009", "DiabetoCare Inc",
                today.plusDays(7), today.minusDays(70), "Diabetic Supplies", UnitType.TABLET, 200, new BigDecimal("2.75"), "E1-Shelf1");

        // Expired medicines (with stock - wasted)
        createMedicine(store, "1234567890132", "Amlodipine 5mg", "BATCH010", "CardioMed Inc",
                today.minusDays(10), today.minusDays(120), "Cardio Supplies", UnitType.TABLET, 150, new BigDecimal("3.25"), "A3-Shelf1");
        
        createMedicine(store, "1234567890133", "Atorvastatin 10mg", "BATCH011", "CholesterolCare Ltd",
                today.minusDays(5), today.minusDays(100), "Cholesterol Supplies", UnitType.TABLET, 80, new BigDecimal("6.50"), "A3-Shelf2");
        
        createMedicine(store, "1234567890134", "Losartan 50mg", "BATCH012", "BP Control Pharma",
                today.minusDays(30), today.minusDays(150), "BP Supplies", UnitType.TABLET, 120, new BigDecimal("4.75"), "A3-Shelf3");

        // Expired medicines (no stock - already sold)
        createMedicine(store, "1234567890135", "Furosemide 40mg", "BATCH013", "KidneyCare Inc",
                today.minusDays(20), today.minusDays(110), "Kidney Supplies", UnitType.TABLET, 0, new BigDecimal("2.00"), "B3-Shelf1");

        // More normal stock medicines
        createMedicine(store, "1234567890136", "Azithromycin 250mg", "BATCH014", "AntibioMed Corp",
                today.plusDays(250), today.minusDays(40), "Antibiotic Supplies", UnitType.TABLET, 400, new BigDecimal("8.00"), "C2-Shelf1");
        
        createMedicine(store, "1234567890137", "Montelukast 10mg", "BATCH015", "RespiratoryCare Ltd",
                today.plusDays(220), today.minusDays(35), "Respiratory Supplies", UnitType.TABLET, 250, new BigDecimal("5.50"), "C2-Shelf2");
        
        createMedicine(store, "1234567890138", "Pantoprazole 40mg", "BATCH016", "Digestive Health Ltd",
                today.plusDays(300), today.minusDays(45), "Digestive Supplies", UnitType.TABLET, 350, new BigDecimal("6.00"), "C2-Shelf3");
        
        createMedicine(store, "1234567890139", "Levothyroxine 50mcg", "BATCH017", "HormoneCare Inc",
                today.plusDays(280), today.minusDays(55), "Hormone Supplies", UnitType.TABLET, 180, new BigDecimal("7.25"), "D2-Shelf1");
        
        createMedicine(store, "1234567890140", "Metronidazole 400mg", "BATCH018", "AntibioMed Corp",
                today.plusDays(190), today.minusDays(28), "Antibiotic Supplies", UnitType.TABLET, 220, new BigDecimal("3.75"), "D2-Shelf2");
        
        createMedicine(store, "1234567890141", "Diclofenac 50mg", "BATCH019", "PainRelief Pharma",
                today.plusDays(160), today.minusDays(18), "Pain Relief Supplies", UnitType.TABLET, 280, new BigDecimal("4.50"), "E2-Shelf1");
        
        createMedicine(store, "1234567890142", "Atenolol 50mg", "BATCH020", "CardioMed Inc",
                today.plusDays(140), today.minusDays(12), "Cardio Supplies", UnitType.TABLET, 190, new BigDecimal("3.00"), "E2-Shelf2");

        log.info("Seed data initialization completed successfully!");
        log.info("Test credentials:");
        log.info("  Username: admin / manager / pharmacist");
        log.info("  Password: password123");
    }

    private void createMedicine(Store store, String barcode, String name, String batchNo, String manufacturer,
                               LocalDate expiryDate, LocalDate purchaseDate, String supplier, UnitType unitType,
                               Integer totalUnits, BigDecimal unitPrice, String location) {
        Medicine medicine = Medicine.builder()
                .store(store)
                .barcode(barcode)
                .name(name)
                .batchNo(batchNo)
                .manufacturer(manufacturer)
                .expiryDate(expiryDate)
                .purchaseDate(purchaseDate)
                .supplier(supplier)
                .unitType(unitType)
                .totalUnits(totalUnits)
                .unitPrice(unitPrice)
                .location(location)
                .build();
        medicineRepository.save(medicine);
    }
}

