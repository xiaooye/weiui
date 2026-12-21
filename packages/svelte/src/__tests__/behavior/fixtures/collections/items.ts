export const FRUIT = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];

export const options = (labels: readonly string[]) =>
  labels.map((label) => ({ value: label.toLowerCase(), label }));

export const TOPPINGS = options(["Cheese", "Mushrooms", "Olives", "Peppers", "Pineapple"]).map(
  (topping) => (topping.value === "olives" ? { ...topping, disabled: true } : topping),
);
