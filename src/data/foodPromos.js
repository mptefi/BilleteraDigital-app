export const foodCategories = [
  { id: "burgers", label: "Hamburguesas", icon: "fast-food-outline" },
  { id: "pizza", label: "Pizza", icon: "pizza-outline" },
  { id: "desserts", label: "Dulces", icon: "cafe-outline" },
];

const demoLocations = {
  miraflores: { name: "Parque Kennedy", district: "Miraflores", latitude: -12.1218, longitude: -77.0299 },
  barranco: { name: "Parque Municipal", district: "Barranco", latitude: -12.1496, longitude: -77.0214 },
  sanIsidro: { name: "Parque El Olivar", district: "San Isidro", latitude: -12.1011, longitude: -77.0352 },
  sanBorja: { name: "Parque de la Felicidad", district: "San Borja", latitude: -12.1005, longitude: -76.9944 },
};

export const foodPromos = [
  {
    id: "combo-brasa",
    category: "burgers",
    merchant: "Brasa Urbana",
    title: "Combo Brasa",
    description: "Hamburguesa de res con queso, papas fritas y bebida personal.",
    price: 15.90,
    regularPrice: 24.90,
    image: require("../../assets/promos/burger.jpg"),
    locations: [demoLocations.miraflores, demoLocations.barranco, demoLocations.sanIsidro],
  },
  {
    id: "pizza-pepperoni",
    category: "pizza",
    merchant: "La Esquina Pizza",
    title: "Pizza familiar de pepperoni",
    description: "Pizza familiar de ocho porciones con mozzarella y pepperoni.",
    price: 29.90,
    regularPrice: 44.90,
    image: require("../../assets/promos/pizza.jpg"),
    locations: [demoLocations.miraflores, demoLocations.sanIsidro, demoLocations.sanBorja],
  },
  {
    id: "trio-donas",
    category: "desserts",
    merchant: "Ronda Dulce",
    title: "Trío de donas",
    description: "Tres donas glaseadas con coberturas surtidas.",
    price: 9.90,
    regularPrice: 15.90,
    image: require("../../assets/promos/donuts.jpg"),
    locations: [demoLocations.barranco, demoLocations.sanBorja, demoLocations.miraflores],
  },
];

export const money = (amount) => `S/ ${amount.toFixed(2)}`;
export const discount = (promo) => Math.round((1 - promo.price / promo.regularPrice) * 100);

export function distanceInKm(from, to) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const latitudeDelta = radians(to.latitude - from.latitude);
  const longitudeDelta = radians(to.longitude - from.longitude);
  const arc = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(longitudeDelta / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(arc)));
}
