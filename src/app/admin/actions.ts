'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin, signInAdmin, signOutAdmin } from '@/lib/admin/auth';
import { generateProductDetails } from "@/lib/product-details-generator";
const text = (form: FormData, key: string, max = 200) => String(form.get(key) ?? '').trim().slice(0, max);
const uuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const positiveInteger = (value: string) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0;

export async function loginAction(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) redirect('/admin/login?error=missing');
  const result = await signInAdmin(email, password);
  if (result.error) redirect(`/admin/login?error=${encodeURIComponent(result.error)}`);
  redirect('/admin');
}

export async function logoutAction() {
  await signOutAdmin();
}

export async function uploadProductImage(formData: FormData) {
  const { client } = await requireAdmin();

  const file = formData.get("image");

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose an image first");
  }

  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  ) {
    throw new Error("Use a JPG, PNG, or WebP image under 5 MB");
  }

  const signature = new Uint8Array(
    await file.slice(0, 12).arrayBuffer()
  );

  const isPng =
    signature.length >= 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every(
      (byte, index) => signature[index] === byte
    );

  const isJpeg =
    signature.length >= 3 &&
    signature[0] === 255 &&
    signature[1] === 216 &&
    signature[2] === 255;

  const isWebp =
    signature.length >= 12 &&
    String.fromCharCode(...signature.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...signature.slice(8, 12)) === "WEBP";

  if (
    !(
      (file.type === "image/png" && isPng) ||
      (file.type === "image/jpeg" && isJpeg) ||
      (file.type === "image/webp" && isWebp)
    )
  ) {
    throw new Error(
      "The file content does not match its image type"
    );
  }

  const safeName =
    file.name
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, "-")
      .replace(/^-|-$/g, "") || "product-image";

  const path = `${crypto.randomUUID()}-${safeName}`;

  const { error } = await client.storage
    .from("product-images")
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(
      error.message.includes("Bucket not found")
        ? "The product-images storage bucket is not configured yet."
        : "Image upload failed. Check storage access and try again."
    );
  }

  const {
    data: { publicUrl },
  } = client.storage
    .from("product-images")
    .getPublicUrl(path);

  return publicUrl;
}

export async function saveProduct(formData: FormData) {
  const { client } = await requireAdmin();
  const id = text(formData, 'id', 40), name = text(formData, 'name', 120), categoryId = text(formData, 'category_id', 40);
  const slug = text(formData, 'slug', 140).toLowerCase() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (name.length < 2 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !uuid(categoryId) || (id && !uuid(id))) redirect('/admin/products?notice=Check%20the%20product%20name%2C%20slug%2C%20and%20category');
  const active = formData.get('is_active') === 'on';
  const featured = formData.get('is_featured') === 'on';

  const foodType = text(formData, 'food_type', 20);

 if (foodType !== 'veg' && foodType !== 'non_veg') {
  redirect('/admin/products?notice=Please%20select%20a%20valid%20food%20type');
 }  const imageFile = formData.get("image");

const { data: category, error: categoryError } = await client
  .from("categories")
  .select("name")
  .eq("id", categoryId)
  .single();

if (categoryError || !category) {
  redirect("/admin/products?notice=Invalid%20product%20category");
}

const generatedDetails = generateProductDetails(
  name,
  category.name,
  foodType,
);
let imageUrl = text(formData, "image_url", 1000);

if (imageFile instanceof File && imageFile.size > 0) {
  try {
    imageUrl = await uploadProductImage(formData);
  } catch (error) {
    redirect(
      `/admin/products?notice=${encodeURIComponent(
        error instanceof Error
          ? error.message
          : "Image upload failed"
      )}`
    );
  }
}
  const values = {
  name,
  slug,
  category_id: categoryId,
  food_type: foodType,
  short_description: generatedDetails.short_description,
  description: generatedDetails.description,
  ingredients: generatedDetails.ingredients,
  storage_instructions: generatedDetails.storage_instructions,
  shelf_life: generatedDetails.shelf_life,
  is_active: active,
  is_featured: featured,
  image_url: imageUrl || null,
};
  const productResult = id
    ? await client.from('products').update(values).eq('id', id).select('id').single()
    : await client.from('products').insert(values).select('id').single();
  if (productResult.error || !productResult.data) redirect('/admin/products?notice=Product%20could%20not%20be%20saved');
  const variants = (['250g', '500g', '1kg'] as const).flatMap((weight) => {
    const price = text(formData, `${weight}_price`, 12), stock = text(formData, `${weight}_stock`, 12), sku = text(formData, `${weight}_sku`, 80);
    if (!price && !stock && !sku) return [];
    if (!positiveInteger(price) || (stock && !/^\d+$/.test(stock))) redirect('/admin/products?notice=Variant%20price%20and%20stock%20must%20be%20valid%20whole%20numbers');
    if (stock && (!Number.isSafeInteger(Number(stock)) || Number(stock) > 1_000_000)) redirect('/admin/products?notice=Stock%20must%20be%20a%20valid%20quantity');
    return [{ product_id: productResult.data.id, weight, price: Number(price), ...(sku ? { sku } : {}), is_active: true }];
  });
  if (variants.length) {
    const { error } = await client.from('product_variants').upsert(variants, { onConflict: 'product_id,weight' });
    if (error) redirect('/admin/products?notice=Product%20saved%2C%20but%20a%20variant%20could%20not%20be%20saved');
    for (const variant of variants) {
      const stock = text(formData, `${variant.weight}_stock`, 12);
      if (!stock) continue;
      const { data: row, error: lookupError } = await client.from('product_variants').select('id').eq('product_id', productResult.data.id).eq('weight', variant.weight).single();
      if (lookupError || !row) redirect('/admin/products?notice=Could%20not%20load%20variant%20stock');
      const { error: stockError } = await client.rpc('admin_set_variant_stock', { p_variant_id: row.id, p_stock: Number(stock) });
      if (stockError) redirect('/admin/products?notice=Price%20saved%2C%20but%20stock%20could%20not%20be%20adjusted');
    }
  }
  revalidatePath('/'); revalidatePath('/shop'); revalidatePath('/admin/products');
  redirect(
  `/admin/products?notice=Product%20saved&productId=${encodeURIComponent(
    String(productResult.data.id)
  )}`
);
}

export async function deleteProduct(formData: FormData) {
  const { client } = await requireAdmin();

  const id = text(formData, 'delete_id', 40);

  if (!id) {
    redirect('/admin/products?notice=Product%20ID%20is%20missing');
  }

  // Get product image URL before deleting the product
  const { data: product, error: productReadError } = await client
    .from('products')
    .select('id,image_url')
    .eq('id', id)
    .maybeSingle();

  if (productReadError || !product) {
    redirect('/admin/products?notice=Product%20not%20found');
  }

  const imageUrl = product.image_url;

  // Delete variants
  const { error: variantError } = await client
    .from('product_variants')
    .delete()
    .eq('product_id', id);

  if (variantError) {
    redirect(
      `/admin/products?notice=${encodeURIComponent(
        'Product variants could not be deleted'
      )}`
    );
  }

  // Delete product
  const { error: productError } = await client
    .from('products')
    .delete()
    .eq('id', id);

  if (productError) {
    redirect(
      `/admin/products?notice=${encodeURIComponent(
        'Product could not be deleted'
      )}`
    );
  }

  // Delete product image from Supabase Storage
  if (imageUrl) {
    try {
      const marker =
        '/storage/v1/object/public/product-images/';

      if (imageUrl.includes(marker)) {
        const storagePath = decodeURIComponent(
          imageUrl.split(marker)[1]
        );

        if (storagePath) {
          const { error: storageError } = await client.storage
            .from('product-images')
            .remove([storagePath]);

          if (storageError) {
            console.error(
              'Storage image deletion error:',
              storageError
            );
          }
        }
      }
    } catch (error) {
      console.error('Image deletion error:', error);
    }
  }

  revalidatePath('/');
  revalidatePath('/shop');
  revalidatePath('/admin/products');
  revalidatePath('/admin/inventory');

  redirect(
    `/admin/products?notice=${encodeURIComponent(
      'Product and image deleted'
    )}`
  );
}

export async function saveCategory(formData: FormData) {
  const { requireAdmin } = await import('@/lib/admin/auth'); const { client } = await requireAdmin();
  const id = text(formData, 'id', 40), name = text(formData, 'name', 100), slug = text(formData, 'slug', 120).toLowerCase() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (name.length < 2 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || (id && !uuid(id))) redirect('/admin/categories?notice=Check%20the%20category%20name%20and%20slug');
  const result = id ? await client.from('categories').update({ name, slug }).eq('id', id) : await client.from('categories').insert({ name, slug });
  if (result.error) redirect('/admin/categories?notice=Category%20could%20not%20be%20saved');
  revalidatePath('/admin/categories'); revalidatePath('/shop'); redirect('/admin/categories?notice=Category%20saved');
}

export async function deleteCategory(formData: FormData) {
  const { client } = await requireAdmin();

  const id = text(formData, "id", 40);

  if (!uuid(id)) {
    redirect("/admin/categories?notice=Invalid%20category");
  }

  // Check whether products are still using this category.
  const { count, error: checkError } = await client
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);

  if (checkError) {
    redirect(
      "/admin/categories?notice=Could%20not%20check%20category%20usage"
    );
  }

  if ((count ?? 0) > 0) {
    redirect(
      "/admin/categories?notice=Cannot%20delete%20a%20category%20that%20has%20products"
    );
  }

  const { error } = await client
    .from("categories")
    .delete()
    .eq("id", id);

  if (error) {
    redirect(
      `/admin/categories?notice=${encodeURIComponent(
        "Category could not be deleted"
      )}`
    );
  }

  revalidatePath("/admin/categories");
  revalidatePath("/shop");

  redirect("/admin/categories?notice=Category%20deleted");
}

export async function saveCoupon(formData: FormData) {
  const { requireAdmin } = await import('@/lib/admin/auth'); const { client } = await requireAdmin();
  const id = text(formData, 'id', 40), code = text(formData, 'code', 32).toUpperCase(), type = text(formData, 'discount_type', 12), amount = text(formData, 'discount_value', 12), expires = text(formData, 'expires_at', 30);
  if (!/^[A-Z0-9_-]{3,32}$/.test(code) || !['fixed','percent'].includes(type) || !positiveInteger(amount) || (type === 'percent' && Number(amount) > 100) || (id && !uuid(id))) redirect('/admin/coupons?notice=Check%20coupon%20code%20and%20discount');
  const values = { code, discount_type: type, discount_value: Number(amount), active: formData.get('active') === 'on', expires_at: expires || null };
  const result = id ? await client.from('coupons').update(values).eq('id', id) : await client.from('coupons').insert(values);
  if (result.error) redirect('/admin/coupons?notice=Coupon%20could%20not%20be%20saved');
  revalidatePath('/admin/coupons'); redirect('/admin/coupons?notice=Coupon%20saved');
}

export async function deleteCoupon(formData: FormData) {
  const { client } = await requireAdmin();

  const id = text(formData, "id", 40);

  if (!uuid(id)) {
    redirect("/admin/coupons?notice=Invalid%20coupon");
  }

  const { error } = await client
    .from("coupons")
    .delete()
    .eq("id", id);

  if (error) {
    redirect(
      `/admin/coupons?notice=${encodeURIComponent(
        "Coupon could not be deleted"
      )}`
    );
  }

  revalidatePath("/admin/coupons");

  redirect("/admin/coupons?notice=Coupon%20deleted");
}

export async function updateOrderStatus(formData: FormData) {
  const { requireAdmin } = await import('@/lib/admin/auth'); const { client } = await requireAdmin();
  const id = text(formData, 'id', 40), status = text(formData, 'status', 32), shippingStatus = text(formData, 'shipping_status', 32);
  const orderStatuses = ['PENDING','PAYMENT_PENDING','PAID','CONFIRMED','PROCESSING','PACKED','SHIPPED','OUT_FOR_DELIVERY','DELIVERED','CANCELLED','REFUND_PENDING','REFUNDED'];
  const shippingStatuses = ['PENDING','READY_TO_SHIP','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED'];
  if (!uuid(id) || !orderStatuses.includes(status) || !shippingStatuses.includes(shippingStatus)) redirect('/admin/orders?notice=Invalid%20order%20status');
  const { data: current, error: readError } = await client.from('orders').select('payment_status').eq('id', id).maybeSingle();
  if (readError || !current) redirect('/admin/orders?notice=Order%20could%20not%20be%20loaded');
  if (status === 'PAID' && current.payment_status !== 'PAID') redirect('/admin/orders?notice=Payment%20status%20is%20provider-controlled');
  if (status === 'REFUNDED' && current.payment_status !== 'REFUNDED') redirect('/admin/orders?notice=Record%20a%20refund%20only%20after%20the%20payment%20provider%20confirms%20it');
  if (status === 'CANCELLED' && current.payment_status === 'PAID') redirect('/admin/orders?notice=Paid%20orders%20require%20a%20refund%20workflow%20before%20cancellation');
  const { error } = await client.from('orders').update({ status, shipping_status: shippingStatus }).eq('id', id);
  if (error) redirect('/admin/orders?notice=Order%20status%20could%20not%20be%20updated');
  revalidatePath('/admin/orders'); redirect('/admin/orders?notice=Order%20updated');
}

export async function setInventoryStock(formData: FormData) {
  const { requireAdmin } = await import('@/lib/admin/auth'); const { client } = await requireAdmin();
  const id = text(formData, 'variant_id', 40), stock = text(formData, 'stock', 12);
  if (!uuid(id) || !/^\d+$/.test(stock) || !Number.isSafeInteger(Number(stock))) redirect('/admin/inventory?notice=Enter%20a%20valid%20stock%20quantity');
  const { error } = await client.rpc('admin_set_variant_stock', { p_variant_id: id, p_stock: Number(stock) });
  if (error) redirect('/admin/inventory?notice=Stock%20could%20not%20be%20updated');
  revalidatePath('/admin/inventory'); redirect('/admin/inventory?notice=Stock%20updated');
}

export async function saveAllInventoryStock(formData: FormData) {
  const { requireAdmin } = await import("@/lib/admin/auth");
  const { client } = await requireAdmin();

  const variantIds = formData.getAll("variant_id");

  if (!variantIds.length) {
    redirect(
      "/admin/inventory?notice=No%20inventory%20variants%20submitted"
    );
  }

  let updated = 0;

  for (const rawId of variantIds) {
    const id = String(rawId);

    if (!uuid(id)) {
      redirect(
        "/admin/inventory?notice=Invalid%20variant%20ID"
      );
    }

    const rawStock = formData.get(`stock_${id}`);

    // Ignore variants that have no stock value.
    if (rawStock === null || String(rawStock).trim() === "") {
      continue;
    }

    const stock = String(rawStock).trim();

    if (
      !/^\d+$/.test(stock) ||
      !Number.isSafeInteger(Number(stock)) ||
      Number(stock) > 1_000_000
    ) {
      redirect(
        "/admin/inventory?notice=Invalid%20stock%20quantity"
      );
    }

    const { error } = await client.rpc(
      "admin_set_variant_stock",
      {
        p_variant_id: id,
        p_stock: Number(stock),
      }
    );

    if (error) {
      console.error(
        "Inventory update error:",
        error
      );

      redirect(
        "/admin/inventory?notice=Stock%20could%20not%20be%20updated"
      );
    }

    updated++;
  }

  if (updated === 0) {
    redirect(
      "/admin/inventory?notice=No%20stock%20changes%20to%20save"
    );
  }

  revalidatePath("/admin/inventory");

  redirect(
    "/admin/inventory?notice=Inventory%20updated%20successfully"
  );
}

export async function deleteCustomer(formData: FormData) {
  const { client } = await requireAdmin();

  const id = text(formData, "id", 40);

  if (!uuid(id)) {
    redirect("/admin/customers?notice=Invalid%20customer");
  }

  const { error } = await client
    .from("customers")
    .delete()
    .eq("id", id);

  if (error) {
    redirect(
      `/admin/customers?notice=${encodeURIComponent(
        "Customer could not be deleted. They may have existing orders."
      )}`
    );
  }

  revalidatePath("/admin/customers");

  redirect("/admin/customers?notice=Customer%20deleted");
}

export async function saveSiteSetting(formData: FormData) {
  const { client } = await requireAdmin();
  const key = text(formData, 'key', 80), raw = text(formData, 'value', 4000);
  if (!/^[a-z][a-z0-9_.-]{1,79}$/.test(key) || !raw) redirect('/admin/settings?notice=Enter%20a%20valid%20setting%20key%20and%20value');
  let value: unknown;
  try { value = JSON.parse(raw); } catch { value = raw; }
  const { error } = await client.from('site_settings').upsert({ key, value }, { onConflict: 'key' });
  if (error) redirect('/admin/settings?notice=Setting%20could%20not%20be%20saved');
  revalidatePath('/admin/settings'); redirect('/admin/settings?notice=Setting%20saved');
}

export async function deleteSiteSetting(formData: FormData) {
  const { client } = await requireAdmin();

  const key = text(formData, "key", 80);

  if (!/^[a-z][a-z0-9_.-]{1,79}$/.test(key)) {
    redirect("/admin/settings?notice=Invalid%20setting%20key");
  }

  const { error } = await client
    .from("site_settings")
    .delete()
    .eq("key", key);

  if (error) {
    redirect(
      `/admin/settings?notice=${encodeURIComponent(
        "Setting could not be deleted"
      )}`
    );
  }

  revalidatePath("/admin/settings");
  revalidatePath("/");

  redirect("/admin/settings?notice=Setting%20deleted");
}