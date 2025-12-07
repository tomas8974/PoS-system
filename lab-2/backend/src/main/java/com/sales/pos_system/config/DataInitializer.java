package com.sales.pos_system.config;

import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.entity.Service;
import com.sales.pos_system.catalog.repository.ProductRepository;
import com.sales.pos_system.catalog.repository.ServiceRepository;
import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.MerchantPlan;
import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.common.enums.PaymentStatus;
import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.inventory.entity.StockItem;
import com.sales.pos_system.inventory.repository.StockItemRepository;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.order.entity.Order;
import com.sales.pos_system.order.entity.OrderLine;
import com.sales.pos_system.order.repository.OrderLineRepository;
import com.sales.pos_system.order.repository.OrderRepository;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final MerchantRepository merchantRepository;
    private final ProductRepository productRepository;
    private final ServiceRepository serviceRepository;
    private final PasswordEncoder passwordEncoder;
    private final OrderRepository orderRepository;
    private final OrderLineRepository orderLineRepository;
    private final StockItemRepository stockItemRepository;

    @Override
    public void run(String... args) {
        if (userRepository.findByEmail("admin").isEmpty()) {
            log.info("Creating default admin user...");

            // Create default merchant first (required for user)
            Merchant merchant = Merchant.builder()
                    .name("CPS Admin")
                    .email("admin@cps.com")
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

            // Create food service employee with password "123"
            User foodServiceEmployee = User.builder()
                    .email("employee")
                    .fullName("Food Service Employee")
                    .passwordHash(passwordEncoder.encode("123"))
                    .role(UserRole.EMPLOYEE)
                    .employeeType(EmployeeType.FOOD_SERVICE)
                    .status(UserStatus.ACTIVE)
                    .merchant(merchant)
                    .build();
            userRepository.save(foodServiceEmployee);

            log.info("Default food service employee created: email='employee', password='123'");

            // Create beauty spa employee with password "123"
            User beautySpaEmployee = User.builder()
                    .email("stylist")
                    .fullName("Beauty Spa Stylist")
                    .passwordHash(passwordEncoder.encode("123"))
                    .role(UserRole.EMPLOYEE)
                    .employeeType(EmployeeType.BEAUTY_SPA)
                    .status(UserStatus.ACTIVE)
                    .merchant(merchant)
                    .build();
            userRepository.save(beautySpaEmployee);

            log.info("Default beauty spa employee created: email='stylist', password='123'");

            // Create regular user with password "123"
            User regularUser = User.builder()
                    .email("user")
                    .fullName("Regular User")
                    .passwordHash(passwordEncoder.encode("123"))
                    .role(UserRole.USER)
                    .status(UserStatus.ACTIVE)
                    .merchant(merchant)
                    .build();
            userRepository.save(regularUser);

            log.info("Default regular user created: email='user', password='123'");

            Merchant merchant2 = Merchant.builder()
            .name("Business")
            .email("admin@business.com")
            .phone("+1234567890")
            .plan(MerchantPlan.PRO)
            .build();
                merchant2 = merchantRepository.save(merchant2);

                // Create admin user with password "123"
                User adminUser2 = User.builder()
                        .email("admin2")
                        .fullName("Administrator2")
                        .passwordHash(passwordEncoder.encode("123"))
                        .role(UserRole.OWNER)
                        .status(UserStatus.ACTIVE)
                        .merchant(merchant2)
                        .build();
                adminUser2 = userRepository.save(adminUser2);

                // Update merchant with owner
                merchant2.setOwnerUserId(adminUser2.getId());
                merchantRepository.save(merchant2);

                log.info("NEW MERCHANT: Default admin2 user created: email='admin2', password='123'");
                


            // Create test products for Stripe payment testing
            log.info("Creating test products for payment testing...");
            
            // Product 1: 10 EUR - for simple testing
            Product product1 = Product.builder()
                    .name("Premium Hair Gel")
                    .description("Professional strong hold hair gel - 10 EUR")
                    .basePrice(new BigDecimal("10.00"))
                    .sku("GEL-001")
                    .merchant(merchant)
                    .build();
            productRepository.save(product1);
            
            // Product 2: 25 EUR
            Product product2 = Product.builder()
                    .name("Organic Shampoo")
                    .description("Natural organic shampoo for all hair types - 25 EUR")
                    .basePrice(new BigDecimal("25.00"))
                    .sku("SHMP-001")
                    .merchant(merchant2)
                    .build();
            productRepository.save(product2);
            
            // Product 3: 50 EUR - for larger transactions
            Product product3 = Product.builder()
                    .name("Professional Conditioner Set")
                    .description("Complete conditioning system - 50 EUR")
                    .basePrice(new BigDecimal("50.00"))
                    .sku("COND-SET-001")
                    .merchant(merchant)
                    .build();
            productRepository.save(product3);
            
            // Product 4: 100 EUR - for bulk testing
            Product product4 = Product.builder()
                    .name("Premium Care Bundle")
                    .description("Complete hair care bundle package - 100 EUR")
                    .basePrice(new BigDecimal("100.00"))
                    .sku("BUNDLE-001")
                    .merchant(merchant)
                    .build();
            productRepository.save(product4);
            
            log.info("4 test products created for payment testing");

                StockItem stockItem = StockItem.builder()
                        .product(product1)
                        .merchant(merchant)
                        .quantityOnHand(4)
                        .reservedQuantity(0)
                        .build();
                stockItemRepository.save(stockItem);
                log.info("Stock item for product1 created");

                StockItem stockItem2 = StockItem.builder()
                        .product(product2)
                        .merchant(merchant)
                        .quantityOnHand(8)
                        .reservedQuantity(0)
                        .build();
                stockItemRepository.save(stockItem2);
                log.info("Stock item for product2 created");

            // Create test services
            log.info("Creating test services...");
            
            Service service1 = Service.builder()
                    .name("Haircut Service")
                    .description("Professional haircut - 45 minutes")
                    .durationMinutes(45)
                    .basePrice(new BigDecimal("25.00"))
                    .merchant(merchant)
                    .build();
            serviceRepository.save(service1);
            
            Service service2 = Service.builder()
                    .name("Hair Coloring")
                    .description("Full hair coloring with consultation - 90 minutes")
                    .durationMinutes(90)
                    .basePrice(new BigDecimal("60.00"))
                    .merchant(merchant)
                    .build();
            serviceRepository.save(service2);
            
            Service service3 = Service.builder()
                    .name("Beard Trim")
                    .description("Quick beard trim and shaping - 20 minutes")
                    .durationMinutes(20)
                    .basePrice(new BigDecimal("15.00"))
                    .merchant(merchant)
                    .build();
            serviceRepository.save(service3);
            
            log.info("3 test services created");

            Order order = Order.builder()
                        .merchant(merchant)
                        .createdBy(foodServiceEmployee)
                        .status(OrderStatus.OPEN)
                        .paymentStatus(PaymentStatus.PAID)
                        .closedAt(null)
                        .build();
                orderRepository.save(order);
                
                OrderLine orderLine = OrderLine.builder()
                        .order(order)
                        .product(product1)
                        .service(null)
                        .employee(null)
                        .quantity(2)
                        .unitPriceCents(product1.getBasePrice())
                        .taxRate(null)
                        .lineTotalCents(BigDecimal.valueOf(39.98))
                        .build();

                OrderLine orderLine2 = OrderLine.builder()
                        .order(order)
                        .product(product2)
                        .service(null)
                        .employee(null)
                        .quantity(3)
                        .unitPriceCents(product2.getBasePrice())
                        .taxRate(null)
                        .lineTotalCents(BigDecimal.valueOf(29.97))
                        .build();
                order.addLine(orderLine);
                order.addLine(orderLine2);
                orderLineRepository.save(orderLine);
                orderLineRepository.save(orderLine2);
                orderRepository.save(order);

            

                log.info("Created order with 2 order lines");
        } else {
            log.info("Admin user already exists, skipping initialization");
        }

    }
}
