# Point of Sales System

**Team members:** Kipras Kazarinas, Lukas Jasiulionis, Matas Sipavičius, Nikita Savickis, Tomas Kazonas

This project was part of the Software Design course at Vilnius University in 2025 Autumn semester.

[Old readme](README.old.md)

[Source code is located in /lab-2](/lab-2/)

## Project Description

Simulating a Software-as-a-Service (SaaS) startup platform designed for small and medium businesses in the **catering** (restaurants, bars, cafés) and **beauty** (barbers, hairdressers, spas) sectors. Businesses subscribe to a plan and get access to a tailored management portal for their employees and administrators.

The system is operated entirely by business employees — customers only provide payment and contact information for bookings.

## Demos
- [Demo of PoS catering business employee (Youtube)](https://youtu.be/T-BLIP4QIgA)<br>
- [Demo of PoS beauty business employee (Youtube)](https://youtu.be/uaVZvT8Nepg)<br>
- [Demo of PoS business admin (Youtube)](https://youtu.be/jtyYG1pn98A)

## Features

### Order Management
- Create, modify, and cancel orders
- Split bill across multiple payments
- Accept cash, card (Stripe), and gift card payments
- Apply discounts and tips to orders
- Immutable closed orders — tax and discount changes never affect historical records
- Receipt with costs, taxes, discounts, and service charges
- Refund support for closed orders

### Reservation Management
- Book appointments with time, employee, service, and customer details
- Modify or cancel reservations on customer request
- SMS notifications on booking confirmation (Twilio)

### Business Management
- Manage employees
- Manage products/services with variations
- Tax management with time-bounded effective dates
- Service charge and discount management (per-item or per-order, time-limited)
- Dynamic inventory tracking — stock reduced automatically on purchase
- Multi-business support — each business managed independently

### User Roles
- **Super Admin** — full system access, can manage any business
- **Manager/Owner** — manages their own business, employees, and settings
- **Employee** — handles orders and reservations within their assigned business

## Technologies

- **Java Spring Boot** — REST API backend
- **React + MUI** — frontend (Worker and Manager portals)
- **Stripe** — card payment processing
- **Twilio** — SMS notifications for reservations

# How to run

Running the project 
\*Note, you need the correct .env variables to run the project sorry :(

## LOCAL
On:
```sh
docker compose --profile local up --build
```
Off:
```sh
docker compose --profile local down -v
```

## Remote
On: 
```sh
docker compose up --build
```
Off:
```sh
docker compose down -v
```

## Folders
`frontend` > The frontend code part of lab-2 (React+MUI)<br>
`backend` > The backend endpoints for the system<br>
`impl-docs` > Short for "Implementation documents", contains the original documents we inherited from team *ChillBill* (API yaml file + technical document) for lab-2.
