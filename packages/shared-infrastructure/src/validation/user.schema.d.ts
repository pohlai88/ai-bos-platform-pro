import { z } from 'zod';
export declare const UserSchema: z.ZodObject<
  {
    id: z.ZodString;
    email: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    name: z.ZodString;
    role: z.ZodEnum<{
      admin: 'admin';
      owner: 'owner';
      manager: 'manager';
      editor: 'editor';
      viewer: 'viewer';
      guest: 'guest';
    }>;
    permissions: z.ZodOptional<z.ZodArray<z.ZodString>>;
    tenantId: z.ZodOptional<z.ZodString>;
    createdAt: z.ZodOptional<z.ZodString>;
    updatedAt: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
>;
export declare const CreateUserSchema: z.ZodObject<
  {
    email: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    name: z.ZodString;
    role: z.ZodEnum<{
      admin: 'admin';
      owner: 'owner';
      manager: 'manager';
      editor: 'editor';
      viewer: 'viewer';
      guest: 'guest';
    }>;
    tenantId: z.ZodOptional<z.ZodString>;
    password: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
>;
export declare const UpdateUserSchema: z.ZodObject<
  {
    email: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    name: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<
      z.ZodEnum<{
        admin: 'admin';
        owner: 'owner';
        manager: 'manager';
        editor: 'editor';
        viewer: 'viewer';
        guest: 'guest';
      }>
    >;
    permissions: z.ZodOptional<z.ZodArray<z.ZodString>>;
    tenantId: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
>;
export declare const UserLoginSchema: z.ZodObject<
  {
    email: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    password: z.ZodString;
  },
  z.core.$strip
>;
export declare const UserPasswordResetSchema: z.ZodObject<
  {
    email: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    token: z.ZodString;
    newPassword: z.ZodString;
  },
  z.core.$strip
>;
export type User = z.infer<typeof UserSchema>;
export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
export type UserLoginInput = z.infer<typeof UserLoginSchema>;
export type UserPasswordResetInput = z.infer<typeof UserPasswordResetSchema>;
