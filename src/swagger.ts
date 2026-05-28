import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Mini Lead CRM API',
      version: '1.0.0',
      description: 'API documentation for the Superleap Backend Intern Assessment',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    components: {
      schemas: {
        Lead: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string', nullable: true },
            status: { type: 'string', enum: ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST'] },
            source: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        CreateLeadInput: {
          type: 'object',
          required: ['name', 'email'],
          properties: {
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string' },
            source: { type: 'string' },
          },
        },
      },
    },
    paths: {
      '/leads': {
        get: {
          summary: 'Get all leads',
          parameters: [
            {
              in: 'query',
              name: 'status',
              schema: { type: 'string', enum: ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST'] },
              required: false,
              description: 'Filter leads by status',
            },
          ],
          responses: {
            '200': {
              description: 'List of leads',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/Lead' } },
                },
              },
            },
          },
        },
        post: {
          summary: 'Create a new lead',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CreateLeadInput' },
              },
            },
          },
          responses: {
            '201': {
              description: 'Lead created successfully',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Lead' } },
              },
            },
            '400': { description: 'Validation failed or email already exists' },
          },
        },
      },
      '/leads/{id}': {
        get: {
          summary: 'Get a lead by ID',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            '200': { description: 'Lead details', content: { 'application/json': { schema: { $ref: '#/components/schemas/Lead' } } } },
            '404': { description: 'Lead not found' },
          },
        },
        put: {
          summary: 'Update a lead',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateLeadInput' } } },
          },
          responses: {
            '200': { description: 'Lead updated successfully', content: { 'application/json': { schema: { $ref: '#/components/schemas/Lead' } } } },
            '400': { description: 'Validation failed or email taken' },
            '404': { description: 'Lead not found' },
          },
        },
        delete: {
          summary: 'Delete a lead',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            '200': { description: 'Lead deleted successfully' },
            '404': { description: 'Lead not found' },
          },
        },
      },
      '/leads/{id}/status': {
        patch: {
          summary: 'Update lead status',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: { status: { type: 'string', enum: ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST'] } },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Status updated successfully', content: { 'application/json': { schema: { $ref: '#/components/schemas/Lead' } } } },
            '400': { description: 'Invalid status transition' },
            '404': { description: 'Lead not found' },
          },
        },
      },
      '/leads/bulk': {
        post: {
          summary: 'Bulk create leads',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/CreateLeadInput' } } } },
          },
          responses: {
            '200': { description: 'Bulk operation result' },
          },
        },
        put: {
          summary: 'Bulk update leads',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    allOf: [
                      { type: 'object', required: ['id'], properties: { id: { type: 'string', format: 'uuid' } } },
                      { $ref: '#/components/schemas/CreateLeadInput' },
                    ],
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Bulk operation result' },
          },
        },
      },
    },
  },
  apis: [], 
};

const specs = swaggerJsdoc(options);

export const setupSwagger = (app: Express) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
  console.log('Swagger docs available at http://localhost:3000/api-docs');
};
