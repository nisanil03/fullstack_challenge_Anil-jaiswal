# Database Schema

## User

| Field | Type | Notes |
|-------|------|-------|
| name | String | required |
| email | String | required, unique |
| password | String | bcrypt hashed |
| createdAt | Date | auto |
| updatedAt | Date | auto |

## Note

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId | ref User |
| title | String | default "Untitled" |
| content | String | |
| tags | [String] | |
| category | String | default "General" |
| summary | String | from AI |
| actionItems | [String] | from AI |
| isArchived | Boolean | default false |
| isPublic | Boolean | default false |
| shareId | String | UUID when shared |
| aiUsed | Boolean | |
| aiUsageCount | Number | |
| createdAt / updatedAt | Date | auto |
