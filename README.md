# 3-Tier Student Management Portal on AWS

## Project Overview
This project demonstrates how to build and deploy a highly available, scalable, and secure 3-tier web application on Amazon Web Services (AWS).
The Student Management Portal runs inside Docker containers on Amazon EC2 instances, with incoming traffic distributed by an Application Load Balancer and student records stored in a private Amazon RDS MySQL database. Auto Scaling automatically manages the EC2 instances based on demand, and GitHub Actions handles automatic code deployments.

## Architecture
![Architecture Diagram](./3-tier architecture.png)

Internet → Internet Gateway → Application Load Balancer (ALB) → Target Group → Auto Scaling Group (EC2 + Docker) → Amazon RDS MySQL

## AWS Services Used
- Amazon VPC (Public & Private Subnets)
- Amazon EC2
- Application Load Balancer (ALB)
- Target Group
- Auto Scaling Group (ASG)
- Launch Template
- Amazon RDS (MySQL)
- Amazon CloudWatch & SNS
- Security Groups

## Key Features
- Highly available 3-tier architecture across multiple Availability Zones
- Load balancing using Application Load Balancer (ALB)
- Automatic scaling and self-healing using Auto Scaling Group
- Isolated private database tier using Amazon RDS MySQL and Security Groups
- Containerized application deployment using Docker
- Automated CI/CD deployment pipeline using GitHub Actions
- Real-time CPU monitoring and email alerts using CloudWatch and SNS

## Technologies Used
- Node.js & Express.js
- HTML, CSS, JavaScript
- MySQL
- Docker
- GitHub Actions
- AWS

## Project Objective
The main objective of this project is to design, deploy, and automate a real-world 3-tier cloud application using AWS networking, containerization, monitoring, and CI/CD best practices.

## Future Scope
- Add HTTPS using AWS Certificate Manager (SSL/TLS)
- Add Route 53 for custom domain management
- Migrate infrastructure setup to Terraform (Infrastructure as Code)
- Store Docker images in Amazon ECR
