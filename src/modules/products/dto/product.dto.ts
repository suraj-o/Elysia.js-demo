import { t } from "elysia";

export const CreateProductDto = t.Object({
  name: t.String({ minLength: 2, description: "Product name" }),
  description: t.Optional(t.String({ description: "Product description" })),
  price: t.Number({ minimum: 0, description: "Price in USD" }),
  stock: t.Number({ minimum: 0, description: "Stock quantity" }),
  category: t.String({ minLength: 1, description: "Product category" }),
  image_url: t.Optional(t.String({ description: "Image URL" })),
});

export const UpdateProductDto = t.Object({
  name: t.Optional(t.String({ minLength: 2 })),
  description: t.Optional(t.String()),
  price: t.Optional(t.Number({ minimum: 0 })),
  stock: t.Optional(t.Number({ minimum: 0 })),
  category: t.Optional(t.String({ minLength: 1 })),
  image_url: t.Optional(t.String()),
  is_active: t.Optional(t.Boolean()),
});

export const ProductParamsDto = t.Object({
  id: t.String({ description: "Product ID" }),
});

export const ProductQueryDto = t.Object({
  page: t.Optional(t.Numeric({ minimum: 1, default: 1 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, default: 20 })),
  category: t.Optional(t.String({ description: "Filter by category" })),
  search: t.Optional(t.String({ description: "Search in name/description" })),
  min_price: t.Optional(t.Numeric({ minimum: 0 })),
  max_price: t.Optional(t.Numeric({ minimum: 0 })),
  in_stock: t.Optional(t.BooleanString({ description: "Only show in-stock items" })),
});
