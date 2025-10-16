# 🚑 Blockchain-Secured Medical Aid Registries for Epidemics

Welcome to a decentralized solution for managing medical aid during epidemics! This project uses the Stacks blockchain and Clarity smart contracts to create transparent, tamper-proof registries for tracking medical supplies like vaccines, PPE, and equipment. It eliminates central points of failure, reduces corruption risks, and ensures real-time visibility for governments, NGOs, and healthcare providers—perfect for scenarios like pandemics where supply chains can break down.

## ✨ Features
🔒 Immutable registration of medical supplies  
📍 Real-time tracking of supply locations and status  
📊 Transparent distribution logs to prevent hoarding or mismanagement  
🚨 Automated alerts for low stock or expiration  
🤝 Role-based access for suppliers, distributors, and recipients  
📈 Reporting tools for auditing and analytics  
✅ Verification of supply authenticity to combat counterfeits  
🌍 Global accessibility without relying on fragile central databases  

## 🛠 How It Works
This project leverages 8 Clarity smart contracts to handle different aspects of the supply chain. Each contract is designed for modularity, security, and efficiency on the Stacks blockchain.

### Smart Contracts Overview
1. **RegistryContract**: Core registry for adding new medical supplies with unique IDs, descriptions, quantities, and expiration dates.  
2. **SupplierContract**: Allows verified suppliers to register batches of supplies, including origin details and hashes for authenticity.  
3. **DistributorContract**: Manages the transfer of supplies between entities, logging each step immutably.  
4. **TrackerContract**: Tracks the real-time status and location of supplies using updates from authorized parties.  
5. **VerificationContract**: Provides functions to verify ownership, authenticity, and chain of custody for any supply item.  
6. **AlertContract**: Monitors stock levels and sends on-chain alerts for shortages, expirations, or anomalies.  
7. **RoleManagementContract**: Handles user roles (e.g., supplier, distributor, auditor) with access controls and permissions.  
8. **ReportingContract**: Generates immutable reports on supply usage, distribution history, and analytics for auditing.

**For Suppliers**  
- Hash your supply details (e.g., batch number, quantity) using SHA-256.  
- Call `register-supply` in the SupplierContract with the hash, item details, and your verified address.  
- Supplies are now logged immutably, ready for distribution.  

**For Distributors**  
- Use `transfer-supply` in the DistributorContract to move items, specifying recipient and quantity.  
- Each transfer updates the TrackerContract automatically for full traceability.  

**For Verifiers/Auditors**  
- Query `get-supply-details` in the RegistryContract for full info on any item.  
- Call `verify-authenticity` in the VerificationContract to confirm the supply's history.  
- Generate reports via the ReportingContract for compliance checks.  

**For Everyone**  
- Monitor alerts through the AlertContract to respond quickly to shortages.  
That's it! A resilient system ensuring medical aid reaches where it's needed most, without central failures.