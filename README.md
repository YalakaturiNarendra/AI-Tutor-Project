**AI Tutor Project**

AI Tutor Project is an intelligent AI-powered tutoring system built using React, Vite, and Tailwind CSS. The system uses Ollama with the LLaMA 3.2 model for local AI inference and Google Firebase for backend services such as authentication and database storage.

This project provides interactive learning support, dynamic explanations, and personalized tutoring assistance.

**Project Features**

AI-powered tutoring using LLaMA 3.2 through Ollama
Real-time interactive chat assistant
Personalized explanations for learning topics
Firebase Authentication integration
Firestore database support
Modern responsive UI built with Tailwind CSS
Fast development environment powered by Vite

**Technology Stack**
Frontend
React.js
Vite
Tailwind CSS

AI Engine
Ollama
LLaMA 3.2 Model

Backend and Cloud Services
Google Firebase
Firebase Authentication
Cloud Firestore

**How the AI System Works**

The application communicates with the locally running Ollama server.
Ollama runs on http://localhost:11434
 by default.

The LLaMA 3.2 model processes user queries and generates intelligent responses in real time.
Firebase handles user authentication and data storage.

**Project Structure**

AI-Tutor-Project

src folder contains React components and application logic
firebase folder contains Firebase configuration
index.html is the main HTML file
package.json manages dependencies
vite.config.js contains Vite configuration
tailwind.config.js contains Tailwind CSS configuration
.env.local stores environment variables

**Installation and Setup**

Step 1
Clone the repository
git clone https://github.com/YalakaturiNarendra/AI-Tutor-Project.git

Step 2
Navigate into the project folder
cd AI-Tutor-Project

Step 3
Install dependencies
npm install

Step 4
Install Ollama from
https://ollama.com

Verify installation
ollama --version

Step 5
Pull the LLaMA 3.2 model
ollama pull llama3.2

Step 6
Run Ollama
ollama run llama3.2

Step 7
Create a Firebase project in Firebase Console
Enable Authentication and Firestore

Create a file named .env.local and add your Firebase configuration values

VITE_FIREBASE_API_KEY=your_key
VITE_FIREBASE_AUTH_DOMAIN=your_domain
VITE_FIREBASE_PROJECT_ID=your_project_id

Do not push the .env.local file to GitHub.

Step 8
Start the development server
npm run dev

Application runs at
http://localhost:5173

**Security Notes**

Environment variables are stored in .env.local
Sensitive files are excluded using .gitignore

**Author**

Yalakaturi Narendra
GitHub Profile
https://github.com/YalakaturiNarendra
