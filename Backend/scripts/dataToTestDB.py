'''
dataToTestDB.py

Last Edited: 3/25/2026
Developers: Leo Plute
Description: Populates the test Supabase database with 10 known manufacturers
             from test_manufacturers.json. Based on dataToDB.py but points
             to the test DB via TEST_SUPABASE_URL and TEST_SUPABASE_KEY.
             Only used to avoid manual inputs into the test database.

=============================================================
TEST MANUFACTURERS - SEED DATA SUMMARY
=============================================================

1. TEST Manufacturer NY Women
   - Location: New York | Category: Women's | Price: Better
   - Services: Cutting, Sewing, Sample Making
   - Minimums: 1-10 Proto & Samples, 10-50 Prod
   - Products: Evening (Cocktail Dresses, Evening Dresses), Sportswear (Blouses, Skirts)

2. TEST Manufacturer LA Men
   - Location: Los Angeles | Category: Men's | Price: Moderate
   - Services: Cutting, Sewing, Screen Printing, Embroidery
   - Minimums: 50-100 Prod, 100-500 Prod
   - Products: Sportswear (Dress Shirts, Pants, Shorts, T-Shirts), Denim (Jeans, Shorts)

3. TEST Manufacturer Chicago Kids
   - Location: Chicago | Category: Kids' | Price: Budget
   - Services: Sewing, Cutting, Knitting
   - Minimums: 100-500 Prod, 500-1000 Prod
   - Products: Sportswear (T-Shirts, Pants, Shorts), Outerwear (Jackets, Hoodies)

4. TEST Manufacturer Dallas Activewear
   - Location: Dallas | Category: Activewear | Price: Moderate
   - Services: Cutting, Sewing, Dyeing, Sample Making
   - Minimums: 50-100 Prod, 100-500 Prod
   - Products: Activewear (Leggings, Sports Bras, Tank Tops, Shorts)

5. TEST Manufacturer Miami Swimwear
   - Location: Miami | Category: Women's, Men's | Price: Better
   - Services: Cutting, Sewing, Sample Making, Embroidery
   - Minimums: 1-10 Proto & Samples, 10-50 Prod
   - Products: Swimwear (Bikinis, One-Pieces, Board Shorts, Rash Guards)

6. TEST Manufacturer Seattle Outerwear
   - Location: Seattle | Category: Men's, Women's | Price: Designer
   - Services: Cutting, Sewing, Pattern Making, Sample Making
   - Minimums: 10-50 Prod, 50-100 Prod
   - Products: Outerwear (Rain Jackets, Parkas, Fleece Jackets, Vests)

7. TEST Manufacturer Austin Denim
   - Location: Austin | Category: Men's, Women's | Price: Moderate
   - Services: Cutting, Sewing, Dyeing, Distressing
   - Minimums: 100-500 Prod, 500-1000 Prod
   - Products: Denim (Jeans, Jackets, Shorts, Overalls)

8. TEST Manufacturer Boston Formal
   - Location: Boston | Category: Men's | Price: Designer
   - Services: Cutting, Sewing, Tailoring, Sample Making, Pattern Making
   - Minimums: 1-10 Proto & Samples, 10-50 Prod
   - Products: Formal (Suits, Dress Shirts, Trousers, Blazers)

9. TEST Manufacturer Phoenix Budget
   - Location: Phoenix | Category: Unisex | Price: Budget
   - Services: Cutting, Sewing, Screen Printing
   - Minimums: 500-1000 Prod, 1000+ Prod
   - Products: Sportswear (T-Shirts, Hoodies, Sweatpants, Shorts)

10. TEST Manufacturer Portland Sustainable
    - Location: Portland | Category: Women's, Unisex | Price: Better
    - Services: Cutting, Sewing, Dyeing, Sample Making, Knitting
    - Minimums: 10-50 Prod, 50-100 Prod
    - Products: Sportswear (Blouses, Pants, Dresses), Outerwear (Jackets, Vests)

=============================================================
'''

import json
import os
from dotenv import load_dotenv
from supabase import create_client, Client
import logging

logging.basicConfig(
    filename='populate_test_db_log.txt',
    filemode='w',
    format='%(asctime)s - %(levelname)s - %(message)s',
    level=logging.INFO
)

load_dotenv()
supabaseURL = os.getenv("TEST_SUPABASE_URL")
supabaseKey = os.getenv("TEST_SUPABASE_KEY")

if not supabaseURL or not supabaseKey:
    raise EnvironmentError("TEST_SUPABASE_URL and TEST_SUPABASE_KEY must be set in your .env file")

supabase: Client = create_client(supabaseURL, supabaseKey)


def load_manufacturers_json(path):
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)


def insert_manufacturer(manufacturer_data):
    manufacturer = {
        'name': manufacturer_data['Name'],
        'address': manufacturer_data['Company Info'].get('Address'),
        'location': manufacturer_data['Locations'][0] if manufacturer_data['Locations'] else None,
        'phone': manufacturer_data['Company Info'].get('Phone'),
        'email': manufacturer_data['Company Info'].get('Email'),
        'contactee': manufacturer_data['Contact'].get('Contactee'),
        'description': manufacturer_data['Description']
    }

    result = supabase.table('manufacturers').insert(manufacturer).execute()
    manufacturer_id = result.data[0]['manufacturer_id']
    logging.info(f"inserted into manufacturers: {manufacturer_data['Name']} (ID: {manufacturer_id})")
    return manufacturer_id


def insert_service(manufacturer_data):
    for service in manufacturer_data['Services']:
        result = supabase.table('services').select('service_name').eq('service_name', service).execute()
        if result.data:
            logging.info(f"service already exists: {service}")
            continue
        insert_response = supabase.table('services').insert({'service_name': service}).execute()
        logging.info(f"inserted service: {service} (ID: {insert_response.data[0]['service_id']})")


def insert_category(manufacturer_data):
    for category in manufacturer_data['Categories']:
        result = supabase.table('categories').select('category_name').eq('category_name', category).execute()
        if result.data:
            logging.info(f"category already exists: {category}")
            continue
        insert_response = supabase.table('categories').insert({'category_name': category}).execute()
        logging.info(f"inserted category: {category} (ID: {insert_response.data[0]['category_id']})")


def insert_prices(manufacturer_data):
    for price in manufacturer_data['Price']:
        result = supabase.table('prices').select('price_level').eq('price_level', price).execute()
        if result.data:
            logging.info(f"price already exists: {price}")
            continue
        insert_response = supabase.table('prices').insert({'price_level': price}).execute()
        logging.info(f"inserted price: {price} (ID: {insert_response.data[0]['price_id']})")


def insert_minimums(manufacturer_data):
    for minimum in manufacturer_data['Product Minimums']:
        result = supabase.table('minimums').select('minimum_range').eq('minimum_range', minimum).execute()
        if result.data:
            logging.info(f"minimum already exists: {minimum}")
            continue
        insert_response = supabase.table('minimums').insert({'minimum_range': minimum}).execute()
        logging.info(f"inserted minimum: {minimum} (ID: {insert_response.data[0]['minimum_id']})")


def insert_product_categories(manufacturer_data):
    for category_name, products in manufacturer_data['Products'].items():
        result = supabase.table('product_categories').select('product_category_id').eq('category_name', category_name).execute()
        if not result.data:
            insert_response = supabase.table('product_categories').insert({'category_name': category_name}).execute()
            logging.info(f"inserted product_category: {category_name} (ID: {insert_response.data[0]['product_category_id']})")
        else:
            logging.info(f"product_category already exists: {category_name}")

        for product in products:
            if isinstance(product, dict):
                for nested_category_name in product.keys():
                    nested_result = supabase.table('product_categories').select('product_category_id').eq('category_name', nested_category_name).execute()
                    if not nested_result.data:
                        nested_insert = supabase.table('product_categories').insert({'category_name': nested_category_name}).execute()
                        logging.info(f"inserted nested product_category: {nested_category_name} (ID: {nested_insert.data[0]['product_category_id']})")
                    else:
                        logging.info(f"nested product_category already exists: {nested_category_name}")


def insert_product_types(manufacturer_data):
    for category_name, products in manufacturer_data['Products'].items():
        category_result = supabase.table('product_categories').select('product_category_id').eq('category_name', category_name).execute()
        category_id = category_result.data[0]['product_category_id']

        for product in products:
            if isinstance(product, str):
                type_result = supabase.table('product_types').select('product_type_id').eq('product_type_name', product).execute()
                if not type_result.data:
                    supabase.table('product_types').insert({
                        'product_type_name': product,
                        'product_category_id': category_id
                    }).execute()
                    logging.info(f"inserted product_type: {product} under category: {category_name}")
                else:
                    logging.info(f"product_type already exists: {product}")


def insert_manufacturer_services(manufacturer_id, manufacturer_data):
    for service_name in manufacturer_data['Services']:
        service_result = supabase.table('services').select('service_id').eq('service_name', service_name).execute()
        service_id = service_result.data[0]['service_id']
        existing = supabase.table('manufacturer_services').select('*').eq('manufacturer_id', manufacturer_id).eq('service_id', service_id).execute()
        if not existing.data:
            supabase.table('manufacturer_services').insert({'manufacturer_id': manufacturer_id, 'service_id': service_id}).execute()
            logging.info(f"linked manufacturer {manufacturer_id} to service: {service_name}")


def insert_manufacturer_categories(manufacturer_id, manufacturer_data):
    for category_name in manufacturer_data['Categories']:
        category_result = supabase.table('categories').select('category_id').eq('category_name', category_name).execute()
        category_id = category_result.data[0]['category_id']
        existing = supabase.table('manufacturer_categories').select('*').eq('manufacturer_id', manufacturer_id).eq('category_id', category_id).execute()
        if not existing.data:
            supabase.table('manufacturer_categories').insert({'manufacturer_id': manufacturer_id, 'category_id': category_id}).execute()
            logging.info(f"linked manufacturer {manufacturer_id} to category: {category_name}")


def insert_manufacturer_prices(manufacturer_id, manufacturer_data):
    for price_level in manufacturer_data['Price']:
        price_result = supabase.table('prices').select('price_id').eq('price_level', price_level).execute()
        price_id = price_result.data[0]['price_id']
        existing = supabase.table('manufacturer_prices').select('*').eq('manufacturer_id', manufacturer_id).eq('price_id', price_id).execute()
        if not existing.data:
            supabase.table('manufacturer_prices').insert({'manufacturer_id': manufacturer_id, 'price_id': price_id}).execute()
            logging.info(f"linked manufacturer {manufacturer_id} to price: {price_level}")


def insert_manufacturer_minimums(manufacturer_id, manufacturer_data):
    for minimum_range in manufacturer_data['Product Minimums']:
        minimum_result = supabase.table('minimums').select('minimum_id').eq('minimum_range', minimum_range).execute()
        minimum_id = minimum_result.data[0]['minimum_id']
        existing = supabase.table('manufacturer_minimums').select('*').eq('manufacturer_id', manufacturer_id).eq('minimum_id', minimum_id).execute()
        if not existing.data:
            supabase.table('manufacturer_minimums').insert({'manufacturer_id': manufacturer_id, 'minimum_id': minimum_id}).execute()
            logging.info(f"linked manufacturer {manufacturer_id} to minimum: {minimum_range}")


def insert_manufacturer_products(manufacturer_id, manufacturer_data):
    for category_name, products in manufacturer_data['Products'].items():
        for product in products:
            if isinstance(product, str):
                product_result = supabase.table('product_types').select('product_type_id').eq('product_type_name', product).execute()
                product_type_id = product_result.data[0]['product_type_id']
                existing = supabase.table('manufacturer_products').select('*').eq('manufacturer_id', manufacturer_id).eq('product_type_id', product_type_id).execute()
                if not existing.data:
                    supabase.table('manufacturer_products').insert({'manufacturer_id': manufacturer_id, 'product_type_id': product_type_id}).execute()
                    logging.info(f"linked manufacturer {manufacturer_id} to product: {product}")
            elif isinstance(product, dict):
                for nested_category_name, nested_types in product.items():
                    for nested_type in nested_types:
                        nested_result = supabase.table('product_types').select('product_type_id').eq('product_type_name', nested_type).execute()
                        nested_product_type_id = nested_result.data[0]['product_type_id']
                        existing = supabase.table('manufacturer_products').select('*').eq('manufacturer_id', manufacturer_id).eq('product_type_id', nested_product_type_id).execute()
                        if not existing.data:
                            supabase.table('manufacturer_products').insert({'manufacturer_id': manufacturer_id, 'product_type_id': nested_product_type_id}).execute()
                            logging.info(f"linked manufacturer {manufacturer_id} to product: {nested_type}")


def process_manufacturer(manufacturer_data, index):
    try:
        manufacturer_id = insert_manufacturer(manufacturer_data)
        insert_service(manufacturer_data)
        insert_category(manufacturer_data)
        insert_prices(manufacturer_data)
        insert_minimums(manufacturer_data)
        insert_product_categories(manufacturer_data)
        insert_product_types(manufacturer_data)

        insert_manufacturer_services(manufacturer_id, manufacturer_data)
        insert_manufacturer_categories(manufacturer_id, manufacturer_data)
        insert_manufacturer_prices(manufacturer_id, manufacturer_data)
        insert_manufacturer_minimums(manufacturer_id, manufacturer_data)
        insert_manufacturer_products(manufacturer_id, manufacturer_data)

        logging.info(f"Successfully processed: {manufacturer_data['Name']}")
        print(f"[{index}/10] Successfully seeded: {manufacturer_data['Name']}")
        return True

    except Exception as e:
        logging.error(f"Error processing {manufacturer_data.get('Name', 'Unknown')}: {str(e)}")
        print(f"[{index}/10] FAILED: {manufacturer_data.get('Name', 'Unknown')}: {str(e)}")
        return False


def main():
    # resolve path relative to this script's location
    script_dir = os.path.dirname(os.path.abspath(__file__))
    json_path = os.path.join(script_dir, 'test_manufacturers.json')

    manufacturers = load_manufacturers_json(json_path)

    print(f"Seeding test DB with {len(manufacturers)} manufacturers...")
    success_count = 0
    fail_count = 0

    for i, manufacturer in enumerate(manufacturers, 1):
        if process_manufacturer(manufacturer, i):
            success_count += 1
        else:
            fail_count += 1

    print(f"\nSUMMARY: {success_count} succeeded, {fail_count} failed")
    print(f"Check seed_test_log.txt for details")
    logging.info(f"SUMMARY: {success_count} succeeded, {fail_count} failed")


if __name__ == "__main__":
    main()