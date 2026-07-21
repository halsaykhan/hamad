-- Optional sample data for local development / first-run testing.
-- Safe to skip in production.
insert into bungalows (name, slug, description, amenities, capacity, price_per_night, location, is_active)
values
  ('Palm Cove Bungalow', 'palm-cove', 'A breezy one-bedroom bungalow steps from the shore, with a private deck and outdoor shower.', array['wifi','air conditioning','private deck','outdoor shower','beach access'], 2, 145.00, 'North Beach Road', true),
  ('Mangrove Retreat', 'mangrove-retreat', 'Tucked among the mangroves, this two-bedroom bungalow offers total privacy and a kayak launch.', array['wifi','kitchenette','kayak launch','fan cooled'], 4, 195.00, 'Mangrove Point', true),
  ('Sunset Ridge Cottage', 'sunset-ridge', 'Elevated bungalow with panoramic sunset views and a wraparound porch.', array['wifi','air conditioning','porch','bbq grill'], 3, 175.00, 'Ridge Trail 3', true)
on conflict (slug) do nothing;
