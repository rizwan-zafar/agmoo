import { normalizeDistributorPriceTiers } from "@/lib/product";

// Lightweight server-side validation helpers.
// We intentionally avoid pulling in a schema-validation library to keep
// the project dependency-light; these functions are simple and explicit.

export function validateCategory(data) {
  const errors = {};
  if (!data.name || !data.name.trim()) errors.name = "Name is required";
  if (data.status && !["ACTIVE", "INACTIVE"].includes(data.status)) {
    errors.status = "Invalid status";
  }
  return errors;
}

export function validateProduct(data) {
  const errors = {};
  if (!data.name || !data.name.trim()) errors.name = "Name is required";
  if (!data.categoryId) errors.categoryId = "Category is required";

  const variants = Array.isArray(data.variants) ? data.variants : [];
  const named = variants.filter((variant) => String(variant.name || "").trim());
  if (!named.length) {
    errors.variants = "Add at least one variation, for example 100g or 10 pieces";
  } else {
    named.forEach((variant, index) => {
      if (variant.price === undefined || variant.price === "" || isNaN(Number(variant.price)) || Number(variant.price) < 0) {
        errors[`variants.${index}.price`] = "Valid price is required";
      }
      const compareAt = variant.compareAtPrice;
      if (compareAt !== undefined && compareAt !== null && compareAt !== "") {
        if (isNaN(Number(compareAt)) || Number(compareAt) < 0) {
          errors[`variants.${index}.compareAtPrice`] = "Original price must be a valid amount";
        } else if (!isNaN(Number(variant.price)) && Number(compareAt) <= Number(variant.price)) {
          errors[`variants.${index}.compareAtPrice`] = "Original price must be higher than the selling price";
        }
      }
      if (
        variant.stock === undefined ||
        variant.stock === "" ||
        isNaN(Number(variant.stock)) ||
        Number(variant.stock) < 0 ||
        !Number.isInteger(Number(variant.stock))
      ) {
        errors[`variants.${index}.stock`] = "Valid stock quantity is required";
      }
    });
  }

  if (Array.isArray(data.distributorPriceTiers)) {
    const rawTiers = data.distributorPriceTiers.filter(
      (tier) =>
        String(tier?.minQty ?? "").trim() ||
        String(tier?.maxQty ?? "").trim() ||
        String(tier?.price ?? "").trim()
    );

    rawTiers.forEach((tier, index) => {
      const minQty = Number(tier.minQty);
      const maxRaw = tier.maxQty;
      const hasMax = maxRaw !== undefined && maxRaw !== null && String(maxRaw).trim() !== "";
      const maxQty = hasMax ? Number(maxRaw) : null;
      const price = Number(tier.price);

      if (!Number.isInteger(minQty) || minQty < 1) {
        errors[`distributorPriceTiers.${index}.minQty`] = "Enter a valid minimum quantity (1 or more)";
      }
      if (hasMax && (!Number.isInteger(maxQty) || maxQty < minQty)) {
        errors[`distributorPriceTiers.${index}.maxQty`] = "Maximum must be at least the minimum";
      }
      if (Number.isNaN(price) || price < 0) {
        errors[`distributorPriceTiers.${index}.price`] = "Valid tier price is required";
      }
    });

    if (!hasErrors(errors) && rawTiers.length) {
      const tiers = normalizeDistributorPriceTiers(rawTiers);
      if (!tiers.length) {
        errors.distributorPriceTiers = "Fix distributor pricing tiers (quantity ranges and prices).";
      } else {
        for (let i = 1; i < tiers.length; i++) {
          const prev = tiers[i - 1];
          const curr = tiers[i];
          if (prev.maxQty == null) {
            errors.distributorPriceTiers = "Only the last tier can have no maximum quantity.";
            break;
          }
          if (curr.minQty <= prev.maxQty) {
            errors.distributorPriceTiers = "Quantity ranges cannot overlap.";
            break;
          }
        }
      }
    }
  }

  return errors;
}

export function validateBlog(data) {
  const errors = {};
  if (!data.title || !data.title.trim()) errors.title = "Title is required";
  if (!data.content || !data.content.trim()) errors.content = "Content is required";
  if (!data.author || !data.author.trim()) errors.author = "Author is required";
  return errors;
}

export function validateSiteSettings(data) {
  const errors = {};
  if (!data.footerTagline || !String(data.footerTagline).trim()) {
    errors.footerTagline = "Footer tagline is required";
  }
  if (!data.footerAddress || !String(data.footerAddress).trim()) {
    errors.footerAddress = "Address is required";
  }
  if (!data.footerPhone || !String(data.footerPhone).trim()) {
    errors.footerPhone = "Phone is required";
  }
  if (!data.footerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.footerEmail).trim())) {
    errors.footerEmail = "A valid email is required";
  }
  return errors;
}

export function validateContactMessage(data) {
  const errors = {};
  if (!data.name || !data.name.trim()) errors.name = "Name is required";
  if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = "A valid email is required";
  }
  if (!data.message || !data.message.trim()) errors.message = "Message is required";
  return errors;
}

export function validateCheckout(data) {
  const errors = {};
  if (!data.address || !data.address.trim()) {
    errors.address = "Complete address is required";
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = "Enter a valid email or leave it blank";
  }
  if (!Array.isArray(data.items) || data.items.length === 0) {
    errors.items = "Cart is empty";
  }
  return errors;
}

function validateCustomerRegisterBase(data) {
  const errors = {};
  if (!data.name || !data.name.trim()) errors.name = "Name is required";
  if (!data.address || !data.address.trim()) errors.address = "Address is required";

  const email = String(data.email || "")
    .trim()
    .toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "A valid email is required";
  }

  const phone = String(data.phone || "").trim();
  if (!phone || phone.replace(/\D/g, "").length < 7) {
    errors.phone = "A valid phone number is required";
  }

  const password = String(data.password || "");
  const confirmPassword = String(data.confirmPassword || "");
  if (password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
}

export function validateCustomerRegisterRetail(data) {
  return validateCustomerRegisterBase(data);
}

export function validateCustomerRegisterDistributor(data) {
  const errors = validateCustomerRegisterBase(data);
  if (!data.shopName || !data.shopName.trim()) errors.shopName = "Shop name is required";
  const shopPic = String(data.shopPic || "").trim();
  if (!shopPic) errors.shopPic = "Shop photo is required";
  return errors;
}

/** @deprecated use role-specific validators */
export function validateCustomerRegister(data) {
  const role = data.role === "DISTRIBUTOR" ? "DISTRIBUTOR" : "RETAIL";
  return role === "DISTRIBUTOR"
    ? validateCustomerRegisterDistributor(data)
    : validateCustomerRegisterRetail(data);
}

export function validateCustomerLogin(data) {
  const errors = {};
  const email = String(data.email || "")
    .trim()
    .toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Email is required";
  }
  if (!data.password) {
    errors.password = "Password is required";
  }
  return errors;
}

export function validateCustomerAdminAction(action) {
  const allowed = ["approve", "decline", "block", "unblock"];
  if (!action || !allowed.includes(action)) {
    return { action: "Invalid action" };
  }
  return {};
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
