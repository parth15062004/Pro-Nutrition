import User from "../models/User.js";

/**
 * Validates Indian postal PIN codes and general postal codes.
 */
const isValidPincode = (pincode) => {
  if (!pincode || typeof pincode !== "string") return false;
  const cleaned = pincode.trim();
  return /^[1-9][0-9]{3,9}$/.test(cleaned);
};

/**
 * Validates contact mobile/phone number.
 */
const isValidPhone = (phone) => {
  if (!phone || typeof phone !== "string") return false;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
};

/**
 * GET /api/v1/user/profile
 * Retrieves the authenticated customer's profile.
 */
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    return res.status(200).json({
      success: true,
      user: user.toSafeObject()
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/user/profile
 * Updates allowed customer profile fields (name, mobile).
 * Strictly rejects unauthorized modifications to role, email, passwordHash, and IDs.
 */
export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    const { name, mobile, role, email, passwordHash, password, _id } = req.body;

    // Reject tampering with security / immutable fields
    if (role !== undefined && role !== user.role) {
      return res.status(400).json({
        success: false,
        message: "Account role cannot be modified."
      });
    }

    if (email !== undefined && email.toLowerCase().trim() !== user.email.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: "Email address cannot be changed directly. Please contact support or use account verification."
      });
    }

    if (passwordHash !== undefined || password !== undefined) {
      return res.status(400).json({
        success: false,
        message: "Password cannot be updated via the profile endpoint. Use password reset or change password flows."
      });
    }

    if (_id !== undefined && _id.toString() !== user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "Account identifier cannot be modified."
      });
    }

    // Validate and apply Name
    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Full name is required (at least 2 characters)."
        });
      }
      user.name = name.trim();
    }

    // Validate and apply Mobile
    if (mobile !== undefined && mobile !== null && mobile !== "") {
      if (!isValidPhone(mobile)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid 10-digit mobile phone number."
        });
      }
      user.mobile = mobile.replace(/\D/g, "");
    } else if (mobile === "") {
      user.mobile = "";
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: user.toSafeObject()
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/user/addresses
 * Retrieves saved shipping addresses for the authenticated customer.
 * Seamlessly migrates legacy single address if addresses array is empty.
 */
export const getAddresses = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    // Backward-compatibility: if user.addresses is empty but user.address exists, migrate it
    if ((!user.addresses || user.addresses.length === 0) && user.address?.street) {
      user.addresses.push({
        name: user.name || "Default Address",
        phone: user.mobile || "",
        street: user.address.street,
        city: user.address.city || "",
        state: user.address.state || "",
        pincode: user.address.pincode || "",
        country: "India",
        isDefault: true
      });
      await user.save();
    }

    return res.status(200).json({
      success: true,
      count: user.addresses.length,
      addresses: user.addresses
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/user/addresses
 * Adds a new shipping address to the customer's saved address book.
 */
export const addAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    const { name, phone, street, city, state, pincode, country, isDefault } = req.body;

    const trimmedStreet = (street || "").trim();
    const trimmedCity = (city || "").trim();
    const trimmedState = (state || "").trim();
    const trimmedPincode = (pincode || "").trim();
    const trimmedCountry = (country || "India").trim();
    const recipientName = (name || user.name || "").trim();
    const recipientPhone = (phone || user.mobile || "").trim();

    if (!recipientName || recipientName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Recipient name is required (at least 2 characters)."
      });
    }

    if (!isValidPhone(recipientPhone)) {
      return res.status(400).json({
        success: false,
        message: "Valid 10-digit contact phone number is required."
      });
    }

    if (!trimmedStreet || trimmedStreet.length < 3) {
      return res.status(400).json({
        success: false,
        message: "Street address is required (at least 3 characters)."
      });
    }

    if (!trimmedCity || trimmedCity.length < 2) {
      return res.status(400).json({
        success: false,
        message: "City is required (at least 2 characters)."
      });
    }

    if (!trimmedState || trimmedState.length < 2) {
      return res.status(400).json({
        success: false,
        message: "State is required (at least 2 characters)."
      });
    }

    if (!isValidPincode(trimmedPincode)) {
      return res.status(400).json({
        success: false,
        message: "Valid postal PIN code is required."
      });
    }

    // Determine if this address should be default
    const shouldBeDefault = Boolean(isDefault) || user.addresses.length === 0;

    if (shouldBeDefault) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    const newAddress = {
      name: recipientName,
      phone: recipientPhone.replace(/\D/g, ""),
      street: trimmedStreet,
      city: trimmedCity,
      state: trimmedState,
      pincode: trimmedPincode,
      country: trimmedCountry,
      isDefault: shouldBeDefault
    };

    user.addresses.push(newAddress);

    // Sync legacy single address if default
    if (shouldBeDefault) {
      user.address = {
        street: trimmedStreet,
        city: trimmedCity,
        state: trimmedState,
        pincode: trimmedPincode
      };
    }

    await user.save();

    const created = user.addresses[user.addresses.length - 1];

    return res.status(201).json({
      success: true,
      message: "Address saved successfully.",
      address: created,
      addresses: user.addresses
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/user/addresses/:addressId
 * Updates an existing shipping address owned by the customer.
 */
export const updateAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    const { addressId } = req.params;
    const targetAddress = user.addresses.id(addressId);

    if (!targetAddress) {
      return res.status(404).json({
        success: false,
        message: "Address not found."
      });
    }

    const { name, phone, street, city, state, pincode, country, isDefault } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Recipient name is required (at least 2 characters)."
        });
      }
      targetAddress.name = name.trim();
    }

    if (phone !== undefined) {
      if (!isValidPhone(phone)) {
        return res.status(400).json({
          success: false,
          message: "Valid 10-digit contact phone number is required."
        });
      }
      targetAddress.phone = phone.replace(/\D/g, "");
    }

    if (street !== undefined) {
      if (typeof street !== "string" || street.trim().length < 3) {
        return res.status(400).json({
          success: false,
          message: "Street address is required (at least 3 characters)."
        });
      }
      targetAddress.street = street.trim();
    }

    if (city !== undefined) {
      if (typeof city !== "string" || city.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "City is required (at least 2 characters)."
        });
      }
      targetAddress.city = city.trim();
    }

    if (state !== undefined) {
      if (typeof state !== "string" || state.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "State is required (at least 2 characters)."
        });
      }
      targetAddress.state = state.trim();
    }

    if (pincode !== undefined) {
      if (!isValidPincode(pincode)) {
        return res.status(400).json({
          success: false,
          message: "Valid postal PIN code is required."
        });
      }
      targetAddress.pincode = pincode.trim();
    }

    if (country !== undefined) {
      targetAddress.country = (country || "India").trim();
    }

    if (isDefault === true) {
      user.addresses.forEach((addr) => {
        addr.isDefault = addr._id.toString() === targetAddress._id.toString();
      });
      user.address = {
        street: targetAddress.street,
        city: targetAddress.city,
        state: targetAddress.state,
        pincode: targetAddress.pincode
      };
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Address updated successfully.",
      address: targetAddress,
      addresses: user.addresses
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/user/addresses/:addressId
 * Deletes a shipping address from the customer's account.
 */
export const deleteAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    const { addressId } = req.params;
    const targetAddress = user.addresses.id(addressId);

    if (!targetAddress) {
      return res.status(404).json({
        success: false,
        message: "Address not found."
      });
    }

    const wasDefault = targetAddress.isDefault;

    user.addresses.pull(addressId);

    // If deleted address was default, promote first remaining address to default
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
      user.address = {
        street: user.addresses[0].street,
        city: user.addresses[0].city,
        state: user.addresses[0].state,
        pincode: user.addresses[0].pincode
      };
    } else if (user.addresses.length === 0) {
      user.address = {
        street: "",
        city: "",
        state: "",
        pincode: ""
      };
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Address removed successfully.",
      addresses: user.addresses
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/user/addresses/:addressId/default
 * Sets an existing shipping address as the customer's default address.
 */
export const setDefaultAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    const { addressId } = req.params;
    const targetAddress = user.addresses.id(addressId);

    if (!targetAddress) {
      return res.status(404).json({
        success: false,
        message: "Address not found."
      });
    }

    user.addresses.forEach((addr) => {
      addr.isDefault = addr._id.toString() === targetAddress._id.toString();
    });

    user.address = {
      street: targetAddress.street,
      city: targetAddress.city,
      state: targetAddress.state,
      pincode: targetAddress.pincode
    };

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Default address set successfully.",
      addresses: user.addresses
    });
  } catch (error) {
    next(error);
  }
};
