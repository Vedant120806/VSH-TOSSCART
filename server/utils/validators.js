const { z } = require('zod');

const indianPhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/\D/g, ''))
  .refine((v) => /^[6-9]\d{9}$/.test(v) || /^\d{10}$/.test(v), {
    message: 'Enter a valid 10-digit Indian mobile number.',
  });

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password is too long.')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), {
    message: 'Password must include at least one letter and one number.',
  });

const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Full name is required.').max(100),
    email: z.string().trim().email('Enter a valid email address.').max(160).toLowerCase(),
    phone: indianPhoneSchema,
    address: z.string().trim().min(5, 'Please provide your address.').max(400),
    password: passwordSchema,
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match.',
    path: ['confirm_password'],
  });

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  recipient_name: z.string().trim().min(2).max(100),
  phone: indianPhoneSchema,
  line1: z.string().trim().min(4).max(200),
  line2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postal_code: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code.'),
  country: z.string().trim().default('India'),
  is_default: z.boolean().optional().default(false),
});

const productWriteSchema = z.object({
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().max(180).optional(),
  category_id: z.coerce.number().int().positive(),
  brand: z.string().trim().min(1).max(80),
  short_description: z.string().trim().max(400).optional().default(''),
  description: z.string().trim().min(10).max(8000),
  original_price: z.coerce.number().min(0),
  selling_price: z.coerce.number().min(0),
  stock_quantity: z.coerce.number().int().min(0),
  sku: z.string().trim().min(2).max(80),
  is_featured: z.coerce.boolean().optional().default(false),
  is_bestseller: z.coerce.boolean().optional().default(false),
  is_new_arrival: z.coerce.boolean().optional().default(false),
  is_flash_sale: z.coerce.boolean().optional().default(false),
  is_active: z.coerce.boolean().optional().default(true),
  seo_title: z.string().trim().max(160).optional().default(''),
  seo_description: z.string().trim().max(320).optional().default(''),
  images: z.array(z.string().trim().min(1)).optional(),
  specifications: z
    .array(
      z.object({
        spec_key: z.string().trim().min(1).max(80),
        spec_value: z.string().trim().min(1).max(300),
      })
    )
    .optional(),
});

const categoryWriteSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).optional().default(''),
  image_url: z.string().trim().max(500).optional().default(''),
  icon: z.string().trim().max(40).optional().default('grid'),
  display_order: z.coerce.number().int().min(0).optional().default(0),
  is_featured: z.coerce.boolean().optional().default(false),
  seo_title: z.string().trim().max(160).optional().default(''),
  seo_description: z.string().trim().max(320).optional().default(''),
});

const couponWriteSchema = z.object({
  code: z.string().trim().min(3).max(40).toUpperCase(),
  description: z.string().trim().max(300).optional().default(''),
  discount_type: z.enum(['percentage', 'fixed']),
  discount_value: z.coerce.number().positive(),
  min_order_value: z.coerce.number().min(0).default(0),
  max_discount: z.coerce.number().min(0).nullable().optional(),
  usage_limit: z.coerce.number().int().positive().nullable().optional(),
  starts_at: z.string().nullable().optional(),
  expires_at: z.string().nullable().optional(),
  is_active: z.coerce.boolean().optional().default(true),
});

const discountWriteSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(400).optional().default(''),
  discount_type: z.enum(['percentage', 'fixed']),
  discount_value: z.coerce.number().positive(),
  min_purchase: z.coerce.number().min(0).default(0),
  max_discount: z.coerce.number().min(0).nullable().optional(),
  category_id: z.coerce.number().int().positive().nullable().optional(),
  starts_at: z.string().nullable().optional(),
  ends_at: z.string().nullable().optional(),
  is_active: z.coerce.boolean().optional().default(true),
});

const blogWriteSchema = z.object({
  title: z.string().trim().min(5).max(220),
  slug: z.string().trim().max(220).optional(),
  excerpt: z.string().trim().min(10).max(500),
  content_html: z.string().trim().min(30),
  featured_image: z.string().trim().max(600).optional().default(''),
  author_name: z.string().trim().min(2).max(100).default('VSH Editorial'),
  author_role: z.string().trim().max(100).optional().default('Technology Desk'),
  reading_time_min: z.coerce.number().int().min(1).max(60).optional().default(6),
  blog_category_id: z.coerce.number().int().positive().nullable().optional(),
  tags: z.string().trim().max(300).optional().default(''),
  status: z.enum(['draft', 'published']).default('published'),
  seo_title: z.string().trim().max(160).optional().default(''),
  seo_description: z.string().trim().max(320).optional().default(''),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().min(5, 'Please write a short review.').max(1500),
});

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Returned',
];

function formatZodError(err) {
  if (!err || !err.issues) return 'Invalid input provided.';
  return err.issues.map((i) => i.message).join(' ');
}

module.exports = {
  registerSchema,
  loginSchema,
  addressSchema,
  productWriteSchema,
  categoryWriteSchema,
  couponWriteSchema,
  discountWriteSchema,
  blogWriteSchema,
  reviewSchema,
  passwordSchema,
  indianPhoneSchema,
  ORDER_STATUSES,
  formatZodError,
};
