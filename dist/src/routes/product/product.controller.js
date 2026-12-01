"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.toggleDailyDeal = exports.getDailyDeals = exports.RestoreProduct = exports.DeleteProduct = exports.UpdateProduct = exports.getSpecificProductData = exports.listAllProducts = exports.AddProducts = void 0;
const Prisma_1 = __importDefault(require("../../utils/Prisma"));
const s3_utils_1 = require("../../utils/s3.utils");
const AddProducts = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    const { description, imageUrl, price, productName, descriptionTamil, discountedAmount, discountedType, productNameTamil, availableQuantity, categoryId, variants, } = request.body;
    try {
        if (!request.user.isAdmin) {
            return reply.code(403).send({
                status: false,
                data: "You don't have an access to add the product",
            });
        }
        let sellingPrice = 0;
        if (discountedType === "percentage") {
            sellingPrice = Math.round(+price - +price * (+discountedAmount / 100));
        }
        if (discountedType === "mrp") {
            sellingPrice = Math.round(+price - +discountedAmount);
        }
        const processedImageUrls = yield Promise.all(imageUrl.map((img, index) => __awaiter(void 0, void 0, void 0, function* () {
            if (img.startsWith("data:image/") || img.length > 500) {
                return yield (0, s3_utils_1.uploadToS3)(img, `${productName}-${index}.jpg`);
            }
            return img;
        })));
        // Process Variants
        let processedVariants = [];
        if (variants && Array.isArray(variants) && variants.length > 0) {
            processedVariants = yield Promise.all(variants.map((v, index) => __awaiter(void 0, void 0, void 0, function* () {
                const vPrice = v.price || price;
                const vDiscType = v.discountedType || v.discounted_type || discountedType || "percentage";
                const vDiscAmount = v.discountedAmount || v.discounted_amount || discountedAmount || "0";
                let vSellingPrice = 0;
                if (vDiscType === "percentage") {
                    vSellingPrice = Math.round(+vPrice - +vPrice * (+vDiscAmount / 100));
                }
                else if (vDiscType === "mrp") {
                    vSellingPrice = Math.round(+vPrice - +vDiscAmount);
                }
                let vImg = v.imageUrl || null;
                if (vImg && (vImg.startsWith("data:image/") || vImg.length > 500)) {
                    vImg = yield (0, s3_utils_1.uploadToS3)(vImg, `${productName}-variant-${index}.jpg`);
                }
                const vQty = v.availableQuantity !== undefined
                    ? +v.availableQuantity
                    : (v.available_quantity !== undefined ? +v.available_quantity : 5);
                return {
                    name: v.name,
                    imageUrl: vImg || (processedImageUrls[0] || null),
                    price: String(vPrice),
                    discounted_type: vDiscType,
                    discounted_amount: String(vDiscAmount),
                    selling_price: String(vSellingPrice),
                    available_quantity: vQty,
                };
            })));
        }
        else {
            processedVariants = [
                {
                    name: "Standard",
                    imageUrl: processedImageUrls[0] || null,
                    price: String(price),
                    discounted_type: discountedType,
                    discounted_amount: String(discountedAmount),
                    selling_price: String(sellingPrice),
                    available_quantity: availableQuantity ? +availableQuantity : 5,
                },
            ];
        }
        const data = yield Prisma_1.default.product.create({
            data: {
                product_name: productName,
                description: description,
                price: price,
                imageUrl: processedImageUrls,
                description_tamil: descriptionTamil,
                discounted_amount: discountedAmount,
                discounted_type: discountedType,
                product_name_tamil: productNameTamil,
                selling_price: String(sellingPrice),
                available_quantity: availableQuantity ? +availableQuantity : 5,
                categoryId: categoryId || null,
                variants: {
                    create: processedVariants,
                },
            },
            include: {
                variants: true,
            },
        });
        reply.code(200).send({
            status: true,
            message: "Added Successfully!",
            data,
        });
    }
    catch (err) {
        reply.code(500).send({
            status: false,
            data: err,
        });
        console.log({ err });
    }
});
exports.AddProducts = AddProducts;
const listAllProducts = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    const { includeDeleted, categories, category, categoryId } = request.query;
    const rawCategories = categories || category || categoryId;
    try {
        const whereClause = {};
        if (includeDeleted !== "true") {
            whereClause.isDeleted = false;
        }
        if (rawCategories && rawCategories !== "all") {
            const catList = rawCategories
                .split(",")
                .map((c) => c.trim())
                .filter(Boolean);
            if (catList.length > 0) {
                whereClause.OR = [
                    { categoryId: { in: catList } },
                    { category: { category_id: { in: catList } } },
                    { category: { category_name: { in: catList, mode: "insensitive" } } },
                ];
            }
        }
        const productData = yield Prisma_1.default.product.findMany({
            where: whereClause,
            select: {
                id: true,
                product_name: true,
                product_name_tamil: true,
                selling_price: true,
                price: true,
                discounted_amount: true,
                imageUrl: true,
                discounted_type: true,
                description: true,
                description_tamil: true,
                overall_rating: true,
                review_count: true,
                isDailyDeals: true,
                available_quantity: true,
                categoryId: true,
                variants: {
                    select: {
                        id: true,
                        name: true,
                        imageUrl: true,
                        price: true,
                        discounted_type: true,
                        discounted_amount: true,
                        selling_price: true,
                        available_quantity: true,
                    },
                },
                category: {
                    select: {
                        id: true,
                        category_name: true,
                        category_id: true,
                        category_image: true,
                    },
                },
            },
        });
        const formattedProducts = productData.map((p) => (Object.assign(Object.assign({}, p), { variants: p.variants || [], category: p.category
                ? Object.assign(Object.assign({}, p.category), { name: p.category.category_name, image_url: p.category.category_image }) : null })));
        reply.code(200).send({
            status: true,
            data: formattedProducts,
        });
    }
    catch (err) {
        reply.code(500).send({
            status: false,
            data: err,
        });
    }
});
exports.listAllProducts = listAllProducts;
const getSpecificProductData = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const productInfo = yield Prisma_1.default.product.findFirst({
            where: {
                id: request.params.id,
            },
            include: {
                category: true,
                variants: true,
                reviews: {
                    select: {
                        rating: true,
                        review: true,
                        addedBy: {
                            select: {
                                firstName: true,
                                lastName: true,
                            },
                        },
                    },
                },
            },
        });
        if (productInfo) {
            const formatted = Object.assign(Object.assign({}, productInfo), { variants: productInfo.variants || [], category: productInfo.category
                    ? Object.assign(Object.assign({}, productInfo.category), { name: productInfo.category.category_name, image_url: productInfo.category.category_image }) : null });
            reply.code(200).send({
                status: true,
                data: formatted,
            });
        }
        else {
            reply.code(500).send({
                status: true,
                message: "Product id is invalid",
            });
        }
    }
    catch (err) {
        reply.code(500).send({
            status: false,
            data: err,
        });
    }
});
exports.getSpecificProductData = getSpecificProductData;
const UpdateProduct = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    const { id } = request.params;
    const { description, imageUrl, price, productName, descriptionTamil, discountedAmount, discountedType, productNameTamil, availableQuantity, categoryId, variants, } = request.body;
    try {
        if (!request.user.isAdmin) {
            return reply.code(403).send({
                status: false,
                message: "You don't have access to update products",
            });
        }
        const existingProduct = yield Prisma_1.default.product.findUnique({
            where: { id },
        });
        if (!existingProduct) {
            return reply.code(404).send({
                status: false,
                message: "Product not found",
            });
        }
        let sellingPrice = parseFloat(existingProduct.selling_price);
        // If base fields are provided, update them
        const updateData = {};
        if (productName)
            updateData.product_name = productName;
        if (productNameTamil)
            updateData.product_name_tamil = productNameTamil;
        if (description)
            updateData.description = description;
        if (descriptionTamil)
            updateData.description_tamil = descriptionTamil;
        if (availableQuantity)
            updateData.available_quantity = +availableQuantity;
        if (categoryId !== undefined)
            updateData.categoryId = categoryId || null;
        if (price || discountedAmount || discountedType) {
            const finalPrice = price || existingProduct.price;
            const finalDiscountType = discountedType || existingProduct.discounted_type;
            const finalDiscountAmount = discountedAmount || existingProduct.discounted_amount;
            if (finalDiscountType === "percentage") {
                sellingPrice = Math.round(+finalPrice - +finalPrice * (+finalDiscountAmount / 100));
            }
            else if (finalDiscountType === "mrp") {
                sellingPrice = Math.round(+finalPrice - +finalDiscountAmount);
            }
            updateData.price = finalPrice;
            updateData.discounted_type = finalDiscountType;
            updateData.discounted_amount = finalDiscountAmount;
            updateData.selling_price = String(sellingPrice);
        }
        if (imageUrl) {
            updateData.imageUrl = yield Promise.all(imageUrl.map((img, index) => __awaiter(void 0, void 0, void 0, function* () {
                if (img.startsWith("data:image/") || img.length > 500) {
                    return yield (0, s3_utils_1.uploadToS3)(img, `${productName || existingProduct.product_name}-${index}.jpg`);
                }
                return img;
            })));
        }
        // Process Variants if supplied
        if (variants && Array.isArray(variants) && variants.length > 0) {
            const existingVariants = yield Prisma_1.default.productVariant.findMany({
                where: { productId: id },
            });
            const incomingIds = new Set(variants.map((v) => v.id).filter(Boolean));
            // Remove deleted variants
            const toDelete = existingVariants.filter((v) => !incomingIds.has(v.id));
            if (toDelete.length > 0) {
                yield Prisma_1.default.productVariant.deleteMany({
                    where: { id: { in: toDelete.map((v) => v.id) } },
                });
            }
            // Upsert incoming variants
            for (let i = 0; i < variants.length; i++) {
                const v = variants[i];
                const vPrice = v.price || price || existingProduct.price;
                const vDiscType = v.discountedType || v.discounted_type || discountedType || existingProduct.discounted_type || "percentage";
                const vDiscAmount = v.discountedAmount || v.discounted_amount || discountedAmount || existingProduct.discounted_amount || "0";
                let vSelling = 0;
                if (vDiscType === "percentage") {
                    vSelling = Math.round(+vPrice - +vPrice * (+vDiscAmount / 100));
                }
                else if (vDiscType === "mrp") {
                    vSelling = Math.round(+vPrice - +vDiscAmount);
                }
                const existingV = v.id ? existingVariants.find((ev) => ev.id === v.id) : null;
                let vImg = v.imageUrl !== undefined ? v.imageUrl : (existingV ? existingV.imageUrl : null);
                if (vImg && (vImg.startsWith("data:image/") || vImg.length > 500)) {
                    vImg = yield (0, s3_utils_1.uploadToS3)(vImg, `${productName || existingProduct.product_name}-variant-${i}.jpg`);
                }
                const vQty = v.availableQuantity !== undefined
                    ? +v.availableQuantity
                    : (v.available_quantity !== undefined ? +v.available_quantity : 5);
                if (v.id && existingV) {
                    yield Prisma_1.default.productVariant.update({
                        where: { id: v.id },
                        data: {
                            name: v.name,
                            imageUrl: vImg,
                            price: String(vPrice),
                            discounted_type: vDiscType,
                            discounted_amount: String(vDiscAmount),
                            selling_price: String(vSelling),
                            available_quantity: vQty,
                        },
                    });
                }
                else {
                    yield Prisma_1.default.productVariant.create({
                        data: {
                            productId: id,
                            name: v.name,
                            imageUrl: vImg || (((_a = updateData.imageUrl) === null || _a === void 0 ? void 0 : _a[0]) || ((_b = existingProduct.imageUrl) === null || _b === void 0 ? void 0 : _b[0]) || null),
                            price: String(vPrice),
                            discounted_type: vDiscType,
                            discounted_amount: String(vDiscAmount),
                            selling_price: String(vSelling),
                            available_quantity: vQty,
                        },
                    });
                }
            }
            // Sync base product price with first variant
            const firstV = variants[0];
            if (firstV) {
                const fPrice = firstV.price || updateData.price || existingProduct.price;
                const fDiscType = firstV.discountedType || updateData.discounted_type || existingProduct.discounted_type || "percentage";
                const fDiscAmount = firstV.discountedAmount || updateData.discounted_amount || existingProduct.discounted_amount || "0";
                let fSelling = 0;
                if (fDiscType === "percentage") {
                    fSelling = Math.round(+fPrice - +fPrice * (+fDiscAmount / 100));
                }
                else if (fDiscType === "mrp") {
                    fSelling = Math.round(+fPrice - +fDiscAmount);
                }
                updateData.price = String(fPrice);
                updateData.discounted_type = fDiscType;
                updateData.discounted_amount = String(fDiscAmount);
                updateData.selling_price = String(fSelling);
            }
        }
        const updatedProduct = yield Prisma_1.default.product.update({
            where: { id },
            data: updateData,
            include: {
                variants: true,
            },
        });
        reply.code(200).send({
            status: true,
            message: "Updated Successfully!",
            data: updatedProduct,
        });
    }
    catch (err) {
        console.error({ err });
        reply.code(500).send({
            status: false,
            data: err,
        });
    }
});
exports.UpdateProduct = UpdateProduct;
const DeleteProduct = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = request.params;
    console.log({ id });
    try {
        if (!request.user.isAdmin) {
            return reply.code(403).send({
                status: false,
                message: "You don't have access to delete products",
            });
        }
        // Soft delete the product
        yield Prisma_1.default.product.update({
            where: { id },
            data: { isDeleted: true },
        });
        reply.code(200).send({
            status: true,
            message: "Deleted Successfully!",
        });
    }
    catch (err) {
        console.error({ err });
        reply.code(500).send({
            status: false,
            data: err,
        });
    }
});
exports.DeleteProduct = DeleteProduct;
const RestoreProduct = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = request.params;
    try {
        if (!request.user.isAdmin) {
            return reply.code(403).send({
                status: false,
                message: "You don't have access to restore products",
            });
        }
        yield Prisma_1.default.product.update({
            where: { id },
            data: { isDeleted: false },
        });
        reply.code(200).send({
            status: true,
            message: "Restored Successfully!",
        });
    }
    catch (err) {
        console.error({ err });
        reply.code(500).send({
            status: false,
            data: err,
        });
    }
});
exports.RestoreProduct = RestoreProduct;
const getDailyDeals = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const dailyDeals = yield Prisma_1.default.product.findMany({
            where: {
                isDailyDeals: true,
                isDeleted: false,
            },
            include: {
                variants: true,
            },
        });
        reply.code(200).send({
            status: true,
            data: dailyDeals,
        });
    }
    catch (err) {
        reply.code(500).send({
            status: false,
            data: err,
        });
    }
});
exports.getDailyDeals = getDailyDeals;
const toggleDailyDeal = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = request.params;
    const { isDailyDeals } = request.body;
    try {
        if (!request.user.isAdmin) {
            return reply.code(403).send({
                status: false,
                message: "You don't have access to update daily deals",
            });
        }
        yield Prisma_1.default.product.update({
            where: { id },
            data: { isDailyDeals },
        });
        reply.code(200).send({
            status: true,
            message: isDailyDeals ? "Added to Daily Deals" : "Removed from Daily Deals",
        });
    }
    catch (err) {
        reply.code(500).send({
            status: false,
            data: err,
        });
    }
});
exports.toggleDailyDeal = toggleDailyDeal;
