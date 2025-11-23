package com.sales.pos_system.config;

import com.sales.pos_system.common.enums.MerchantPlan;
import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final MerchantRepository merchantRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.findByEmail("admin").isEmpty()) {
            log.info("Creating default admin user...");

            // Create default merchant first (required for user)
            Merchant merchant = Merchant.builder()
                    .name("ChillBill Admin")
                    .email("admin@chillbill.com")
                    .phone("+1234567890")
                    .plan(MerchantPlan.PRO)
                    .build();
            merchant = merchantRepository.save(merchant);

            // Create admin user with password "123"
            User adminUser = User.builder()
                    .email("admin")
                    .fullName("Administrator")
                    .passwordHash(passwordEncoder.encode("123"))
                    .role(UserRole.OWNER)
                    .status(UserStatus.ACTIVE)
                    .merchant(merchant)
                    .build();
            adminUser = userRepository.save(adminUser);

            // Update merchant with owner
            merchant.setOwnerUserId(adminUser.getId());
            merchantRepository.save(merchant);

            log.info("Default admin user created: email='admin', password='123'");
        } else {
            log.info("Admin user already exists, skipping initialization");
        }
    }
}
