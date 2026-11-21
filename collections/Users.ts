import type { Access, CollectionConfig, FieldAccess, PayloadRequest } from 'payload'

const isAdmin = (req: PayloadRequest) =>
  req.user?.collection === 'admins' ||
  (req.user?.collection === 'users' && req.user.role === 'admin')

const isSelfOrAdmin: Access = ({ req }) => {
  if (!req.user) return false
  if (isAdmin(req)) return true
  if (req.user.collection !== 'users') return false
  return { id: { equals: req.user.id } }
}

const adminFieldAccess: FieldAccess = ({ req }) => isAdmin(req)

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    group: 'Community',
    useAsTitle: 'name',
  },
  auth: true,
  access: {
    create: () => true,
    delete: isSelfOrAdmin,
    read: isSelfOrAdmin,
    update: isSelfOrAdmin,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      defaultValue: 'client',
      options: [
        { label: 'Asker', value: 'client' },
        { label: 'Brain', value: 'brain' },
        { label: 'Circle keeper', value: 'manager' },
        { label: 'Human reviewer', value: 'reviewer' },
        { label: 'Administrator', value: 'admin' },
      ],
      access: {
        create: adminFieldAccess,
        update: adminFieldAccess,
      },
    },
    {
      name: 'headline',
      type: 'text',
    },
    {
      name: 'bio',
      type: 'textarea',
    },
    {
      name: 'avatar',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'skills',
      type: 'relationship',
      relationTo: 'tags',
      hasMany: true,
    },
    { name: 'location', type: 'text' },
    { name: 'languages', type: 'text', hasMany: true },
    { name: 'hourlyRate', type: 'number', min: 0 },
    {
      name: 'availability',
      type: 'select',
      defaultValue: 'open',
      options: [
        { label: 'Open to work', value: 'open' },
        { label: 'Busy', value: 'busy' },
        { label: 'Away', value: 'away' },
      ],
    },
    {
      name: 'portfolio',
      type: 'array',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'url', type: 'text' },
        { name: 'blurb', type: 'textarea' },
      ],
    },
    {
      name: 'isVerifiedHuman',
      type: 'checkbox',
      defaultValue: false,
      access: {
        create: adminFieldAccess,
        update: adminFieldAccess,
      },
    },
    {
      name: 'seeds',
      type: 'number',
      defaultValue: 0,
      access: {
        create: adminFieldAccess,
        update: adminFieldAccess,
      },
    },
    {
      name: 'subscriptionStatus',
      type: 'select',
      defaultValue: 'free',
      options: [
        { label: 'Free', value: 'free' },
        { label: 'Earned', value: 'earned' },
        { label: 'Paid', value: 'paid' },
      ],
      access: {
        create: adminFieldAccess,
        update: adminFieldAccess,
      },
    },
  ],
}
