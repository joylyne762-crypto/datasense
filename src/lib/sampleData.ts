export interface SampleDataset {
  id: string;
  name: string;
  description: string;
  icon: string;
  csvContent: string;
}

export const RETAIL_SALES_CSV = `date,product,category,quantity,unit_price,revenue,region
2024-01-03,Wireless Headphones,Electronics,12,89.99,1079.88,North
2024-01-03,Running Shoes,Footwear,5,129.00,645.00,South
2024-01-04,Smart Watch,Electronics,3,249.99,749.97,East
2024-01-04,Coffee Maker,Appliances,8,79.99,639.92,West
2024-01-05,Yoga Mat,Fitness,15,45.00,675.00,North
2024-01-05,Wireless Headphones,Electronics,7,89.99,629.93,East
2024-01-06,Bluetooth Speaker,Electronics,10,69.99,699.90,South
2024-01-07,Water Bottle,Fitness,25,24.99,624.75,West
2024-01-08,Travel Bag,Accessories,4,149.00,596.00,North
2024-01-09,Wireless Headphones,Electronics,18,89.99,1619.82,South
2024-01-09,Desk Lamp,Office,3,39.99,119.97,East
2024-01-10,Smart Watch,Electronics,2,249.99,499.98,North
2024-01-11,Running Shoes,Footwear,6,129.00,774.00,West
2024-01-12,Notebook Set,Office,4,18.99,75.96,South
2024-01-13,Coffee Maker,Appliances,5,79.99,399.95,North
2024-01-14,Wireless Headphones,Electronics,9,89.99,809.91,West
2024-01-15,Yoga Mat,Fitness,8,45.00,360.00,East
2024-01-16,Bluetooth Speaker,Electronics,7,69.99,489.93,North
2024-01-17,Smart Watch,Electronics,4,249.99,999.96,South
2024-01-18,Water Bottle,Fitness,30,24.99,749.70,West
2024-01-19,Travel Bag,Accessories,2,149.00,298.00,East
2024-01-20,Wireless Headphones,Electronics,14,89.99,1259.86,North
2024-01-21,Running Shoes,Footwear,9,129.00,1161.00,South
2024-01-22,Desk Lamp,Office,2,39.99,79.98,West
2024-01-23,Coffee Maker,Appliances,,79.99,,North
2024-01-24,Smart Watch,Electronics,5,249.99,1249.95,East
2024-01-25,Wireless Headphones,Electronics,11,89.99,989.89,South
2024-01-26,Yoga Mat,Fitness,12,45.00,540.00,West
2024-01-27,Notebook Set,Office,2,18.99,37.98,North
2024-01-28,Bluetooth Speaker,Electronics,6,69.99,419.94,East
2024-02-01,Wireless Headphones,Electronics,16,89.99,1439.84,North
2024-02-01,Running Shoes,Footwear,7,129.00,903.00,West
2024-02-02,Travel Bag,Accessories,3,149.00,447.00,South
2024-02-03,Smart Watch,Electronics,3,249.99,749.97,East
2024-02-04,Coffee Maker,Appliances,6,79.99,479.94,North
2024-02-05,Water Bottle,Fitness,22,24.99,549.78,West
2024-02-06,Wireless Headphones,Electronics,10,89.99,899.90,South
2024-02-07,Yoga Mat,Fitness,9,45.00,405.00,East
2024-02-08,Desk Lamp,Office,1,39.99,39.99,North
2024-02-09,Smart Watch,Electronics,6,249.99,1499.94,West
2024-02-10,Bluetooth Speaker,Electronics,8,69.99,559.92,South
2024-02-11,Wireless Headphones,Electronics,13,89.99,1169.87,East
2024-02-12,Running Shoes,Footwear,4,129.00,516.00,North
2024-02-13,Coffee Maker,Appliances,7,79.99,559.93,West
2024-02-14,Wireless Headphones,Electronics,20,89.99,1799.80,South
2024-02-15,Water Bottle,Fitness,18,24.99,449.82,East
2024-02-16,Travel Bag,Accessories,5,149.00,745.00,North
2024-02-17,Notebook Set,Office,,18.99,,West
2024-02-18,Smart Watch,Electronics,2,249.99,499.98,South
2024-02-19,Yoga Mat,Fitness,11,45.00,495.00,East
2024-02-20,Wireless Headphones,Electronics,8,89.99,719.92,North
2024-02-21,Bluetooth Speaker,Electronics,5,69.99,349.95,West
2024-02-22,Running Shoes,Footwear,8,129.00,1032.00,South
2024-03-01,Wireless Headphones,Electronics,15,89.99,1349.85,East
2024-03-02,Smart Watch,Electronics,4,249.99,999.96,North
2024-03-03,Coffee Maker,Appliances,9,79.99,719.91,West
2024-03-04,Yoga Mat,Fitness,14,45.00,630.00,South
2024-03-05,Water Bottle,Fitness,28,24.99,699.72,East
2024-03-06,Wireless Headphones,Electronics,11,89.99,989.89,North
2024-03-07,Travel Bag,Accessories,3,149.00,447.00,West
2024-03-08,Bluetooth Speaker,Electronics,9,69.99,629.91,South
2024-03-09,Running Shoes,Footwear,6,129.00,774.00,East
2024-03-10,Desk Lamp,Office,2,39.99,79.98,North
2024-03-11,Wireless Headphones,Electronics,17,89.99,1529.83,West
2024-03-12,Smart Watch,Electronics,5,249.99,1249.95,South
2024-03-13,Coffee Maker,Appliances,4,79.99,319.96,East
2024-03-14,Notebook Set,Office,3,18.99,56.97,North
2024-03-15,Wireless Headphones,Electronics,9,89.99,809.91,West
2024-03-16,Water Bottle,Fitness,20,24.99,499.80,South
2024-03-17,Yoga Mat,Fitness,7,45.00,315.00,East
2024-03-18,Travel Bag,Accessories,4,149.00,596.00,North
2024-03-19,Bluetooth Speaker,Electronics,11,69.99,769.89,West
2024-03-20,Running Shoes,Footwear,5,129.00,645.00,South
2024-01-03,Wireless Headphones,Electronics,12,89.99,1079.88,North
2024-01-04,Smart Watch,Electronics,3,249.99,749.97,East`;

export const INVENTORY_CSV = `sku,product_name,category,current_stock,reorder_point,monthly_movement,days_since_last_sale,unit_cost,selling_price
SKU-001,Wireless Headphones Pro,Electronics,156,30,45,2,42.00,89.99
SKU-002,Smart Watch Elite,Electronics,8,15,12,5,110.00,249.99
SKU-003,Cotton T-Shirt Blue,Apparel,342,50,8,12,8.50,29.99
SKU-004,Vintage Desk Clock,Home Decor,89,10,1,127,18.00,49.99
SKU-005,Running Shoes M10,Footwear,14,20,18,3,55.00,129.00
SKU-006,Yoga Mat Premium,Fitness,67,25,22,1,18.00,45.00
SKU-007,Ceramic Coffee Mug,Kitchen,203,40,5,22,3.50,14.99
SKU-008,Bluetooth Speaker Mini,Electronics,31,20,15,8,28.00,69.99
SKU-009,Leather Wallet Black,Accessories,5,15,9,4,12.00,39.99
SKU-010,Resistance Bands Set,Fitness,92,30,7,16,6.00,24.99
SKU-011,Bamboo Cutting Board,Kitchen,178,35,3,45,9.00,28.99
SKU-012,Travel Duffel Bag,Accessories,29,20,11,6,45.00,119.00
SKU-013,Phone Stand Adjustable,Office,41,15,14,9,5.50,19.99
SKU-014,Scented Candle Set,Home Decor,134,20,2,98,4.00,18.99
SKU-015,Protein Shaker Bottle,Fitness,76,30,19,4,4.50,16.99
SKU-016,Mechanical Keyboard,Electronics,3,10,6,11,65.00,149.99
SKU-017,Linen Throw Pillow,Home Decor,247,30,1,143,7.00,34.99
SKU-018,Noise-Cancel Earbuds,Electronics,22,25,28,2,35.00,79.99
SKU-019,Stainless Water Bottle,Fitness,88,40,33,1,7.50,24.99
SKU-020,USB-C Hub 7-Port,Electronics,17,15,8,14,22.00,59.99
SKU-021,Aromatherapy Diffuser,Home Decor,63,15,4,31,14.00,42.99
SKU-022,Gym Gloves,Fitness,38,20,6,19,5.00,19.99
SKU-023,Desk Organizer Wood,Office,112,20,2,86,11.00,38.99
SKU-024,Foldable Treadmill,Fitness,4,5,3,21,380.00,899.00
SKU-025,Anti-Blue Light Glasses,Office,29,15,10,7,8.50,29.99
SKU-026,Cast Iron Skillet,Kitchen,56,15,5,28,18.00,54.99
SKU-027,Laptop Backpack,Accessories,33,20,14,5,28.00,79.99
SKU-028,Foam Roller,Fitness,71,25,9,13,9.00,29.99
SKU-029,Silk Sleep Mask,Accessories,94,20,2,112,3.50,18.99
SKU-030,Smart Plug 4-Pack,Electronics,45,20,16,6,18.00,39.99
SKU-031,Herb Garden Kit,Home Decor,27,10,4,38,12.00,34.99
SKU-032,Cable Management Box,Office,58,15,3,52,8.00,24.99
SKU-033,Jump Rope Speed,Fitness,83,25,12,9,5.50,16.99
SKU-034,Glass Food Containers,Kitchen,41,20,7,17,12.00,36.99
SKU-035,Portable Charger 20K,Electronics,19,20,21,3,22.00,54.99`;

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'retail-sales',
    name: 'Retail Sales — Q1 2024',
    description: '72 transactions across 10 products, 4 regions',
    icon: '🛍️',
    csvContent: RETAIL_SALES_CSV,
  },
  {
    id: 'inventory',
    name: 'Warehouse Inventory',
    description: '35 SKUs with stock levels and movement data',
    icon: '📦',
    csvContent: INVENTORY_CSV,
  },
];
