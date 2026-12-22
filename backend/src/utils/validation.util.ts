import { z } from 'zod';

const dateStringRegex = /^\d{4}-\d{2}-\d{2}$/;

const systemRequirementsSchema = z.object({
  os: z.string().trim().min(1, 'OS is required'),
  processor: z.string().trim().min(1, 'Processor is required'),
  ram: z.string().trim().min(1, 'RAM is required'),
  gpu: z.string().trim().min(1, 'GPU is required'),
  storage: z.string().trim().min(1, 'Storage is required'),
});

export class ValidationSchemas {
  public static readonly registerSchema = z
    .object({
      username: z
        .string()
        .trim()
        .min(3, 'Username must be at least 3 characters')
        .max(50, 'Username must be at most 50 characters')
        .regex(/^[a-zA-Z0-9_.-]+$/, 'Username may only contain letters, numbers, underscores, dots, and hyphens'),
      firstName: z.string().trim().min(1, 'First name is required').max(100),
      lastName: z.string().trim().min(1, 'Last name is required').max(100),
      surname: z.string().trim().min(1, 'Surname is required').max(100),
      email: z.string().trim().email('Invalid email address').max(100),
      phone: z.string().trim().min(6, 'Phone number is required').max(30),
      country: z.string().trim().min(2, 'Country is required').max(50),
      gender: z.enum(['M', 'F']),
      dateOfBirth: z
        .string()
        .regex(dateStringRegex, 'dateOfBirth must be in YYYY-MM-DD format')
        .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid dateOfBirth'),
      password: z.string().min(6, 'Password must be at least 6 characters').max(128),
      confirmPassword: z.string().min(1, 'Confirm password is required'),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    });

  public static readonly loginSchema = z.object({
    identifier: z.string().trim().min(1, 'Username or email is required'),
    password: z.string().min(1, 'Password is required'),
  });

  public static readonly verifyEmailSchema = z.object({
    email: z.string().trim().email('Invalid email address'),
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Verification code must be a 6-digit number'),
  });

  public static readonly emailVerificationRequestSchema = z.object({
    email: z.string().trim().email('Invalid email address'),
  });

  public static readonly gameListQuerySchema = z.object({
    search: z.string().trim().optional(),
    category: z.string().trim().optional(),
    price: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value ? value.toLowerCase() : 'all'))
      .pipe(z.enum(['all', 'free', 'paid'])),
    sort: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value ? value.toLowerCase() : 'highest_rated'))
      .pipe(z.enum(['highest_rated', 'newest', 'price_asc', 'price_desc'])),
  });

  public static readonly createReviewSchema = z.object({
    rating: z
      .number()
      .int('Rating must be between 1 and 5.')
      .min(1, 'Rating must be between 1 and 5.')
      .max(5, 'Rating must be between 1 and 5.'),
    comment: z.string().trim().min(1, 'Comment cannot be empty.').max(2000),
  });

  public static readonly updateReviewSchema = z.object({
    rating: z
      .number()
      .int('Rating must be between 1 and 5.')
      .min(1, 'Rating must be between 1 and 5.')
      .max(5, 'Rating must be between 1 and 5.'),
    comment: z.string().trim().min(1, 'Comment cannot be empty.').max(2000),
  });

  public static readonly addWishlistSchema = z.object({
    gameId: z.string().trim().min(1, 'gameId is required'),
  });

  public static readonly checkoutSchema = z.object({
    gameId: z.string().trim().min(1, 'gameId is required'),
    paymentMethod: z.enum(['CREDIT_CARD', 'E_WALLET', 'GOPAY', 'OVO', 'QRIS']),
    paymentDetails: z
      .object({
        cardholderName: z.string().trim().min(1).max(150).optional(),
        cardNumberLast4: z
          .string()
          .trim()
          .regex(/^\d{4}$/, 'cardNumberLast4 must be 4 digits')
          .optional(),
        provider: z.string().trim().min(1).max(50).optional(),
        phoneNumber: z.string().trim().min(6).max(30).optional(),
      })
      .optional(),
  });

  public static readonly libraryQuerySchema = z.object({
    search: z.string().trim().optional(),
  });

  public static readonly updateUserProfileSchema = z.object({
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(50, 'Username must be at most 50 characters')
      .regex(/^[a-zA-Z0-9_.-]+$/, 'Invalid username format'),
    firstName: z.string().trim().min(1, 'First name is required').max(100),
    lastName: z.string().trim().min(1, 'Last name is required').max(100),
    surname: z.string().trim().min(1, 'Surname is required').max(100),
    phone: z.string().trim().min(6, 'Phone is required').max(30),
    country: z.string().trim().min(2, 'Country is required').max(50),
    gender: z.enum(['M', 'F']),
    dateOfBirth: z
      .string()
      .regex(dateStringRegex, 'dateOfBirth must be in YYYY-MM-DD format')
      .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid dateOfBirth'),
  });

  public static readonly adminCreateGameSchema = z.object({
    title: z.string().trim().min(1, 'Title is required').max(200),
    publisherId: z.string().trim().min(1, 'publisherId is required').max(50),
    category: z.string().trim().min(1, 'Category is required').max(100),
    tags: z.array(z.string().trim().min(1)).default([]),
    description: z.string().trim().min(1, 'Description is required'),
    shortDescription: z.string().trim().min(1).max(300).optional(),
    code: z.string().trim().min(1).max(10).optional(),
    licenseType: z.string().trim().min(1).max(100).optional(),
    isFeatured: z.boolean().optional(),
    price: z.number().int().min(0, 'Price cannot be negative'),
    systemRequirements: systemRequirementsSchema,
  });

  public static readonly adminUpdateGameSchema = z
    .object({
      title: z.string().trim().min(1).max(200).optional(),
      publisherId: z.string().trim().min(1).max(50).optional(),
      category: z.string().trim().min(1).max(100).optional(),
      tags: z.array(z.string().trim().min(1)).optional(),
      description: z.string().trim().min(1).optional(),
      shortDescription: z.string().trim().min(1).max(300).optional(),
      code: z.string().trim().min(1).max(10).optional(),
      licenseType: z.string().trim().min(1).max(100).optional(),
      isFeatured: z.boolean().optional(),
      price: z.number().int().min(0).optional(),
      systemRequirements: systemRequirementsSchema.partial().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    });

  public static readonly adminCreatePublisherSchema = z.object({
    code: z.string().trim().min(1, 'Code is required').max(10),
    name: z.string().trim().min(1, 'Name is required').max(150),
    country: z.string().trim().min(2, 'Country is required').max(100),
    website: z.string().trim().min(1, 'Website is required').max(255),
    contactEmail: z.string().trim().email('Invalid contact email').max(255),
    isSdg8Partner: z.boolean().default(true),
  });
}
