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
exports.updateAddressToCart = exports.updateCartItemQuantity = exports.deleteCartItem = exports.getAllCartItem = exports.addProductsToCart = void 0;
const Prisma_1 = __importDefault(require("../../utils/Prisma"));
const addProductsToCart = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d;
    try {
        const { productId, variantId, cartId: providedCartId } = request.body;
        const userId = request.user.id;
        console.log(`[AddCart] User: ${userId}, Product: ${productId}, Variant: ${variantId}, ProvidedCartId: ${providedCartId}`);
        // 1. Fetch Product Data
        const productData = yield Prisma_1.default.product.findUnique({
            where: { id: productId },
            include: { variants: true },
        });
        if (!productData || productData.isDeleted) {
            console.log(`[AddCart] Product not found or deleted: ${productId}`);
            return reply.code(200).send({
                status: false,
                message: "Product not available",
            });
        }
        // Resolve Variant Data
        let variantData = null;
        if (variantId) {
            variantData = yield Prisma_1.default.productVariant.findUnique({
                where: { id: variantId },
            });
        }
        if (!variantData && productData.variants && productData.variants.length > 0) {
            variantData = productData.variants[0];
        }
        const availableStock = variantData ? variantData.available_quantity : productData.available_quantity;
        if (availableStock <= 0) {
            return reply.code(200).send({
                status: false,
                message: variantData ? `Variant "${variantData.name}" is out of stock` : "Product is out of stock",
            });
        }
        const activePrice = variantData ? variantData.price : productData.price;
        const activeDiscountedAmount = variantData ? variantData.discounted_amount : productData.discounted_amount;
        const activeSellingPrice = variantData ? variantData.selling_price : productData.selling_price;
        const activeVariantId = variantData ? variantData.id : null;
        // 2. Resolve Cart ID (Find existing or leave for creation)
        let finalCartId = providedCartId;
        if (!finalCartId) {
            const existingCart = yield Prisma_1.default.cart.findUnique({
                where: { userId: userId },
            });
            if (existingCart) {
                finalCartId = existingCart.id;
                console.log(`[AddCart] Found existing cart for user: ${finalCartId}`);
            }
        }
        let cartData;
        if (!finalCartId) {
            console.log(`[AddCart] Creating new cart for user: ${userId}`);
            // 3a. Create new cart if none exists
            cartData = yield Prisma_1.default.cart.create({
                data: {
                    userId: userId,
                    discounted_price: activeDiscountedAmount || "0",
                    mrp_price: activePrice || "0",
                    total_price: activeSellingPrice || "0",
                    shippingPrice: "0",
                },
            });
            finalCartId = cartData.id;
            const initialTx = [
                Prisma_1.default.cartItem.create({
                    data: {
                        productId: productId,
                        variantId: activeVariantId,
                        discounted_price: activeDiscountedAmount || "0",
                        mrp_price: activePrice || "0",
                        total_price: activeSellingPrice || "0",
                        selected_quantity: "1",
                        cartId: finalCartId,
                    },
                }),
                Prisma_1.default.product.update({
                    where: { id: productId },
                    data: { available_quantity: { decrement: 1 } },
                }),
            ];
            if (activeVariantId) {
                initialTx.push(Prisma_1.default.productVariant.update({
                    where: { id: activeVariantId },
                    data: { available_quantity: { decrement: 1 } },
                }));
            }
            yield Prisma_1.default.$transaction(initialTx);
        }
        else {
            console.log(`[AddCart] Adding to existing cart: ${finalCartId}`);
            const existingcartData = yield Prisma_1.default.cart.findFirst({
                where: {
                    id: finalCartId,
                },
                include: {
                    address: true,
                },
            });
            // 3b. Add to existing cart
            const existingItem = yield Prisma_1.default.cartItem.findFirst({
                where: {
                    cartId: finalCartId,
                    productId: productId,
                    variantId: activeVariantId,
                },
            });
            if (existingItem) {
                console.log(`[AddCart] Item exists, updating quantity: ${existingItem.id}`);
                const newQuantity = Number(existingItem.selected_quantity) + 1;
                const newDiscountedPrice = String(Number(activeDiscountedAmount || 0) * newQuantity);
                const newMrpPrice = String(Number(activePrice || 0) * newQuantity);
                const newTotalPrice = String(Number(activeSellingPrice || 0) * newQuantity);
                const updateTx = [
                    Prisma_1.default.cartItem.update({
                        where: { id: existingItem.id },
                        data: {
                            selected_quantity: String(newQuantity),
                            discounted_price: newDiscountedPrice,
                            mrp_price: newMrpPrice,
                            total_price: newTotalPrice,
                        },
                    }),
                    Prisma_1.default.product.update({
                        where: { id: productId },
                        data: { available_quantity: { decrement: 1 } },
                    }),
                ];
                if (activeVariantId) {
                    updateTx.push(Prisma_1.default.productVariant.update({
                        where: { id: activeVariantId },
                        data: { available_quantity: { decrement: 1 } },
                    }));
                }
                yield Prisma_1.default.$transaction(updateTx);
            }
            else {
                console.log(`[AddCart] Item not in cart, creating new CartItem`);
                const createTx = [
                    Prisma_1.default.cartItem.create({
                        data: {
                            productId: productId,
                            variantId: activeVariantId,
                            discounted_price: activeDiscountedAmount || "0",
                            mrp_price: activePrice || "0",
                            total_price: activeSellingPrice || "0",
                            selected_quantity: "1",
                            cartId: finalCartId,
                        },
                    }),
                    Prisma_1.default.product.update({
                        where: { id: productId },
                        data: { available_quantity: { decrement: 1 } },
                    }),
                ];
                if (activeVariantId) {
                    createTx.push(Prisma_1.default.productVariant.update({
                        where: { id: activeVariantId },
                        data: { available_quantity: { decrement: 1 } },
                    }));
                }
                yield Prisma_1.default.$transaction(createTx);
            }
            // 4. Recalculate Cart totals and Cleanup orphans
            const allItems = yield Prisma_1.default.cartItem.findMany({
                where: { cartId: finalCartId },
            });
            const productIds = allItems.map((item) => item.productId);
            const existingProducts = yield Prisma_1.default.product.findMany({
                where: { id: { in: productIds } },
                select: { id: true },
            });
            const existingProductIds = new Set(existingProducts.map((p) => p.id));
            const orphanItems = allItems.filter((item) => !existingProductIds.has(item.productId));
            if (orphanItems.length > 0) {
                console.log(`[AddCart] Cleaning up ${orphanItems.length} orphan items for cart ${finalCartId}`);
                yield Prisma_1.default.cartItem.deleteMany({
                    where: { id: { in: orphanItems.map((i) => i.id) } },
                });
            }
            const validItems = allItems.filter((item) => existingProductIds.has(item.productId));
            const totals = validItems.reduce((acc, item) => {
                acc.totalDiscounted += Number(item.discounted_price || 0);
                acc.totalMrp += Number(item.mrp_price || 0);
                acc.totalSelling += Number(item.total_price || 0);
                acc.quantity += Number(item.selected_quantity || 0);
                return acc;
            }, { totalDiscounted: 0, totalMrp: 0, totalSelling: 0, quantity: 0 });
            const data = yield Prisma_1.default.constants.findMany();
            const isFreeDelivery = ((_a = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "1")) === null || _a === void 0 ? void 0 : _a.boolean) === "TRUE";
            const tamilNadu = ((_b = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "2")) === null || _b === void 0 ? void 0 : _b.boolean) || "0";
            const outSideTamilnadu = ((_c = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "3")) === null || _c === void 0 ? void 0 : _c.boolean) || "0";
            const shippingPrice = isFreeDelivery
                ? 0
                : ((_d = existingcartData === null || existingcartData === void 0 ? void 0 : existingcartData.address) === null || _d === void 0 ? void 0 : _d.state) === "Tamil Nadu"
                    ? +tamilNadu
                    : +outSideTamilnadu;
            cartData = yield Prisma_1.default.cart.update({
                where: { id: finalCartId },
                data: {
                    discounted_price: String(totals.totalDiscounted),
                    mrp_price: String(totals.totalMrp),
                    total_price: String(totals.totalSelling + totals.quantity * shippingPrice),
                    shippingPrice: String(totals.quantity * shippingPrice),
                },
                include: {
                    cart_item: {
                        where: {
                            productId: { in: Array.from(existingProductIds) },
                        },
                        include: {
                            product: true,
                        },
                    },
                },
            });
        }
        reply.code(200).send({
            status: true,
            message: "Cart processed successfully",
            data: cartData,
        });
    }
    catch (err) {
        console.error("[AddCart] ERROR:", err);
        reply.code(500).send({
            data: {
                name: err.name,
                message: err.message,
                code: err.code,
                meta: err.meta,
                clientVersion: err.clientVersion,
            },
            status: false,
            message: "Something went wrong!",
        });
    }
});
exports.addProductsToCart = addProductsToCart;
const getAllCartItem = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const userId = request.user.id;
        // 1. Find Cart
        const cart = yield Prisma_1.default.cart.findUnique({
            where: { userId },
        });
        if (!cart) {
            return reply.code(200).send({
                status: true,
                data: null,
                cartId: "0",
            });
        }
        // 2. Expiry Check (7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        if (cart.createdAt < sevenDaysAgo) {
            console.log(`[GetCart] Cart ${cart.id} expired. Clearing and restoring stock.`);
            const items = yield Prisma_1.default.cartItem.findMany({
                where: { cartId: cart.id },
            });
            // Restore stock for all items
            yield Prisma_1.default.$transaction((tx) => __awaiter(void 0, void 0, void 0, function* () {
                for (const item of items) {
                    yield tx.product.update({
                        where: { id: item.productId },
                        data: {
                            available_quantity: { increment: Number(item.selected_quantity) },
                        },
                    });
                }
                yield tx.cartItem.deleteMany({ where: { cartId: cart.id } });
                yield tx.cart.delete({ where: { id: cart.id } });
            }));
            return reply.code(200).send({
                status: true,
                data: null,
                cartId: "0",
                message: "Cart expired and stock restored",
            });
        }
        // 3. Cleanup orphans before fetching
        const allItems = yield Prisma_1.default.cartItem.findMany({
            where: { cartId: cart.id },
        });
        const productIds = allItems.map((item) => item.productId);
        const existingProducts = yield Prisma_1.default.product.findMany({
            where: { id: { in: productIds } },
            select: { id: true },
        });
        const existingProductIds = new Set(existingProducts.map((p) => p.id));
        const orphanItemIds = allItems
            .filter((item) => !existingProductIds.has(item.productId))
            .map((item) => item.id);
        if (orphanItemIds.length > 0) {
            yield Prisma_1.default.cartItem.deleteMany({
                where: { id: { in: orphanItemIds } },
            });
        }
        // 3. Fetch consistent data
        const cartData = yield Prisma_1.default.cart.findUnique({
            where: { id: cart.id },
            include: {
                address: true,
                cart_item: {
                    include: {
                        product: true,
                        variant: true,
                    },
                },
            },
        });
        reply.code(200).send({
            status: true,
            data: cartData,
            cartId: (cartData === null || cartData === void 0 ? void 0 : cartData.id) || "0",
        });
    }
    catch (err) {
        console.error("[GetCart] ERROR:", err);
        reply.code(500).send({
            status: false,
            message: "Something went wrong!",
            data: err,
        });
    }
});
exports.getAllCartItem = getAllCartItem;
const deleteCartItem = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d;
    try {
        const { cartId, cartItemId } = request.body;
        const userId = request.user.id;
        console.log(`[DeleteCart] CartId: ${cartId}, ItemId: ${cartItemId}, User: ${userId}`);
        // Find the item, supporting both primary key (id) or productId fallback
        const cartItemToDelete = yield Prisma_1.default.cartItem.findFirst({
            where: {
                AND: [
                    {
                        OR: [{ id: cartItemId }, { productId: cartItemId }],
                    },
                    { cartId: cartId },
                    { cart: { userId: userId } },
                ],
            },
            include: { product: true, variant: true },
        });
        if (!cartItemToDelete) {
            console.log(`[DeleteCart] Item not found for deletion: ${cartItemId}`);
            return reply.code(200).send({
                status: false,
                message: "Cart item not found",
            });
        }
        const targetItemId = cartItemToDelete.id;
        const cartItems = yield Prisma_1.default.cartItem.findMany({
            where: {
                cartId: cartId,
            },
        });
        const deleteOps = [
            Prisma_1.default.cartItem.delete({
                where: {
                    id: targetItemId,
                },
            }),
            Prisma_1.default.product.update({
                where: { id: cartItemToDelete.productId },
                data: {
                    available_quantity: {
                        increment: Number(cartItemToDelete.selected_quantity),
                    },
                },
            }),
        ];
        if (cartItemToDelete.variantId) {
            deleteOps.push(Prisma_1.default.productVariant.update({
                where: { id: cartItemToDelete.variantId },
                data: {
                    available_quantity: {
                        increment: Number(cartItemToDelete.selected_quantity),
                    },
                },
            }));
        }
        if (cartItems.length > 1) {
            yield Prisma_1.default.$transaction(deleteOps);
            // Recalculate totals
            const remainingItems = yield Prisma_1.default.cartItem.findMany({
                where: { cartId: cartId },
            });
            const { totalDiscounted, totalMrp, totalSelling, totalQuantity } = remainingItems.reduce((acc, item) => {
                acc.totalDiscounted += Number(item.discounted_price || 0);
                acc.totalMrp += Number(item.mrp_price || 0);
                acc.totalSelling += Number(item.total_price || 0);
                acc.totalQuantity += Number(item.selected_quantity || 0);
                return acc;
            }, {
                totalDiscounted: 0,
                totalMrp: 0,
                totalSelling: 0,
                totalQuantity: 0,
            });
            const exisitingCartData = yield Prisma_1.default.cart.findFirst({
                where: {
                    id: cartId,
                },
                include: {
                    address: true,
                },
            });
            const data = yield Prisma_1.default.constants.findMany();
            const isFreeDelivery = ((_a = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "1")) === null || _a === void 0 ? void 0 : _a.boolean) === "TRUE";
            const tamilNadu = ((_b = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "2")) === null || _b === void 0 ? void 0 : _b.boolean) || "0";
            const outSideTamilnadu = ((_c = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "3")) === null || _c === void 0 ? void 0 : _c.boolean) || "0";
            const shippingPrice = isFreeDelivery
                ? 0
                : ((_d = exisitingCartData === null || exisitingCartData === void 0 ? void 0 : exisitingCartData.address) === null || _d === void 0 ? void 0 : _d.state) === "Tamil Nadu"
                    ? +tamilNadu
                    : +outSideTamilnadu;
            const cartData = yield Prisma_1.default.cart.update({
                where: {
                    id: cartId,
                    userId: request.user.id,
                },
                data: {
                    discounted_price: String(totalDiscounted),
                    mrp_price: String(totalMrp),
                    total_price: String(totalSelling + totalQuantity * shippingPrice),
                    shippingPrice: String(totalQuantity * shippingPrice),
                },
            });
            reply.code(200).send({
                status: true,
                data: cartData,
                cartId: cartData.id,
                message: "Deleted Successfully",
            });
        }
        else {
            deleteOps.push(Prisma_1.default.cart.delete({
                where: {
                    id: cartId,
                },
            }));
            yield Prisma_1.default.$transaction(deleteOps);
            reply.code(200).send({
                status: true,
                data: [],
                cartId: "0",
                message: "Deleted Successfully",
            });
        }
    }
    catch (err) {
        reply.code(500).send({
            status: false,
            data: err,
            message: "Something went wrong!",
        });
    }
});
exports.deleteCartItem = deleteCartItem;
const updateCartItemQuantity = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d;
    try {
        const { cartId, cartItemId, quantity } = request.body;
        const userId = request.user.id;
        console.log(`[UpdateQty] User: ${userId}, Cart: ${cartId}, Item: ${cartItemId}, Qty: ${quantity}`);
        if (quantity <= 0) {
            return (0, exports.deleteCartItem)(request, reply);
        }
        // 1. Find the item and verify ownership
        const item = yield Prisma_1.default.cartItem.findFirst({
            where: {
                AND: [
                    {
                        OR: [{ id: cartItemId }, { productId: cartItemId }],
                    },
                    { cartId: cartId },
                    { cart: { userId: userId } },
                ],
            },
            include: { product: true, variant: true },
        });
        if (!item) {
            console.log(`[UpdateQty] Item not found: ${cartItemId}`);
            return reply.code(200).send({
                status: false,
                message: "Cart item not found",
            });
        }
        const product = item.product;
        const variant = item.variant;
        const oldQuantity = Number(item.selected_quantity);
        const quantityDelta = quantity - oldQuantity;
        const availableStock = variant ? variant.available_quantity : product.available_quantity;
        if (quantityDelta > 0 && availableStock < quantityDelta) {
            return reply.code(200).send({
                status: false,
                message: `Only ${availableStock} more items available`,
            });
        }
        // 2. Update the item and product/variant stock
        const unitDiscount = variant ? Number(variant.discounted_amount || 0) : Number(product.discounted_amount || 0);
        const unitPrice = variant ? Number(variant.price || 0) : Number(product.price || 0);
        const unitSelling = variant ? Number(variant.selling_price || 0) : Number(product.selling_price || 0);
        const newDiscountedPrice = String(unitDiscount * quantity);
        const newMrpPrice = String(unitPrice * quantity);
        const newTotalPrice = String(unitSelling * quantity);
        const updateOps = [
            Prisma_1.default.cartItem.update({
                where: { id: item.id },
                data: {
                    selected_quantity: String(quantity),
                    discounted_price: newDiscountedPrice,
                    mrp_price: newMrpPrice,
                    total_price: newTotalPrice,
                },
            }),
            Prisma_1.default.product.update({
                where: { id: product.id },
                data: { available_quantity: { decrement: quantityDelta } },
            }),
        ];
        if (variant) {
            updateOps.push(Prisma_1.default.productVariant.update({
                where: { id: variant.id },
                data: { available_quantity: { decrement: quantityDelta } },
            }));
        }
        yield Prisma_1.default.$transaction(updateOps);
        // 3. Recalculate totals
        const allItems = yield Prisma_1.default.cartItem.findMany({
            where: { cartId: cartId },
        });
        const totals = allItems.reduce((acc, i) => {
            acc.totalDiscounted += Number(i.discounted_price || 0);
            acc.totalMrp += Number(i.mrp_price || 0);
            acc.totalSelling += Number(i.total_price || 0);
            acc.quantity += Number(i.selected_quantity || 0);
            return acc;
        }, { totalDiscounted: 0, totalMrp: 0, totalSelling: 0, quantity: 0 });
        console.log({ allItems });
        const exisitingCartData = yield Prisma_1.default.cart.findFirst({
            where: {
                id: cartId,
            },
            include: {
                address: true,
            },
        });
        const data = yield Prisma_1.default.constants.findMany();
        const isFreeDelivery = ((_a = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "1")) === null || _a === void 0 ? void 0 : _a.boolean) === "TRUE";
        const tamilNadu = ((_b = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "2")) === null || _b === void 0 ? void 0 : _b.boolean) || "0";
        const outSideTamilnadu = ((_c = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "3")) === null || _c === void 0 ? void 0 : _c.boolean) || "0";
        const shippingPrice = isFreeDelivery
            ? 0
            : ((_d = exisitingCartData === null || exisitingCartData === void 0 ? void 0 : exisitingCartData.address) === null || _d === void 0 ? void 0 : _d.state) === "Tamil Nadu"
                ? +tamilNadu
                : +outSideTamilnadu;
        const cartData = yield Prisma_1.default.cart.update({
            where: { id: cartId },
            data: {
                discounted_price: String(totals.totalDiscounted),
                mrp_price: String(totals.totalMrp),
                total_price: String(totals.totalSelling + totals.quantity * shippingPrice),
                shippingPrice: String(totals.quantity * shippingPrice),
            },
            include: {
                cart_item: {
                    include: {
                        product: true,
                    },
                },
            },
        });
        reply.code(200).send({
            status: true,
            message: "Quantity updated successfully",
            data: cartData,
        });
    }
    catch (err) {
        console.error("[UpdateQty] ERROR:", err);
        reply.code(500).send({
            status: false,
            message: "Something went wrong!",
            data: err,
        });
    }
});
exports.updateCartItemQuantity = updateCartItemQuantity;
const updateAddressToCart = (request, reply) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c;
    try {
        const { cartId, addressId } = request.body;
        const userId = request.user.id;
        // 1. Find the item and verify ownership
        const item = yield Prisma_1.default.cart.findFirst({
            where: {
                id: cartId,
            },
            include: {
                cart_item: true,
            },
        });
        console.log({ item });
        if (!item) {
            return reply.code(200).send({
                status: false,
                message: "Cart item not found",
            });
        }
        const address = yield Prisma_1.default.address.findFirst({
            where: {
                id: addressId,
            },
        });
        const allItems = yield Prisma_1.default.cartItem.findMany({
            where: { cartId: cartId },
        });
        const totals = allItems.reduce((acc, i) => {
            acc.totalDiscounted += Number(i.discounted_price || 0);
            acc.totalMrp += Number(i.mrp_price || 0);
            acc.totalSelling += Number(i.total_price || 0);
            acc.quantity += Number(i.selected_quantity || 0);
            return acc;
        }, { totalDiscounted: 0, totalMrp: 0, totalSelling: 0, quantity: 0 });
        const data = yield Prisma_1.default.constants.findMany();
        const isFreeDelivery = ((_a = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "1")) === null || _a === void 0 ? void 0 : _a.boolean) === "TRUE";
        const tamilNadu = ((_b = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "2")) === null || _b === void 0 ? void 0 : _b.boolean) || "0";
        const outSideTamilnadu = ((_c = data === null || data === void 0 ? void 0 : data.find((da) => da.id === "3")) === null || _c === void 0 ? void 0 : _c.boolean) || "0";
        const shippingPrice = isFreeDelivery
            ? 0
            : (address === null || address === void 0 ? void 0 : address.state) === "Tamil Nadu"
                ? +tamilNadu
                : +outSideTamilnadu;
        const totalShippingPrice = shippingPrice * totals.quantity;
        console.log({ shippingPrice, totalShippingPrice });
        yield Prisma_1.default.cart.update({
            where: {
                id: cartId,
            },
            data: {
                addressId: addressId,
                shippingPrice: String(totalShippingPrice),
                total_price: String(totals.totalSelling + totalShippingPrice),
            },
        });
        reply.code(200).send({
            status: true,
            message: "Address updated successfully",
        });
    }
    catch (err) {
        console.error("[UpdateQty] ERROR:", err);
        reply.code(500).send({
            status: false,
            message: "Something went wrong!",
            data: err,
        });
    }
});
exports.updateAddressToCart = updateAddressToCart;
