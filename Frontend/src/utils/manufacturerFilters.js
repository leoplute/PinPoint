export const EMPTY_MANUFACTURER_FILTERS = {
  location: "",
  priceLevels: [],
  minRating: "",
  moq: "",
  productCategories: [],
  services: [],
};

function parseNumericList(values) {
  return values
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isFinite(value));
}

export function parseManufacturerFiltersFromSearch(search) {
  const params = new URLSearchParams(search);

  return {
    location: params.get("location") ?? "",
    priceLevels: parseNumericList(params.getAll("priceLevel")),
    minRating: params.get("rating") ?? "",
    moq: params.get("moq") ?? "",
    productCategories: parseNumericList(params.getAll("productCategory")),
    services: parseNumericList(params.getAll("services")),
  };
}
