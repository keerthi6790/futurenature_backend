import { buildJsonSchemas } from "fastify-zod";
import z from "zod";

const ProductVariantSchema = z.object({
  id: z.string().optional(),
  name: z.string({
    required_error: "Variant name is required",
  }),
  imageUrl: z.string().nullable().optional(),
  price: z.string({
    required_error: "Variant price is required",
  }),
  discountedType: z.enum(["percentage", "mrp"]).optional(),
  discountedAmount: z.string().optional(),
  sellingPrice: z.string().optional(),
  availableQuantity: z.string().optional(),
  discounted_type: z.enum(["percentage", "mrp"]).optional(),
  discounted_amount: z.string().optional(),
  selling_price: z.string().optional(),
  available_quantity: z.string().optional(),
});

const AddProductsRequestSchme = z.object({
  productName: z.string({
    required_error: "Product Name is Required",
  }),
  productNameTamil: z.string({
    required_error: "Product Name in tamil is Required",
  }),
  descriptionTamil: z.string({
    required_error: "Description in tamil is Required",
  }),
  description: z.string({
    required_error: "Description is Required",
  }),
  discountedType: z.enum(["percentage", "mrp"], {
    required_error: "Discounted type is required",
    invalid_type_error:
      "Discounted value only accept two values, percentage or mrp",
  }),
  discountedAmount: z.string({
    required_error: "Discounted amount is required",
  }),
  price: z.string({
    required_error: "Price is Required",
  }),
  imageUrl: z.array(
    z.string({
      required_error: "Image url is Required",
    })
  ),
  availableQuantity: z
    .string({
      required_error: "Available Quantity is Required",
    })
    .optional(),
  categoryId: z.string().nullable().optional(),
  variants: z.array(ProductVariantSchema).optional(),
});

const UpdateProductsRequestSchme = AddProductsRequestSchme.partial();

export type ZodAddProductsRequestSchme = z.infer<
  typeof AddProductsRequestSchme
>;

export type ZodUpdateProductsRequestSchme = z.infer<
  typeof UpdateProductsRequestSchme
>;

export const { schemas: productSchemas, $ref } = buildJsonSchemas(
  {
    AddProductsRequestSchme,
    UpdateProductsRequestSchme,
  },
  { $id: "productSchemas" }
);
