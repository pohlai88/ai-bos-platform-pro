#!/bin/bash
# Download models for Ollama

echo "Downloading Ollama models..."

# Download llama2
ollama pull llama2

# Download codellama (if needed)
ollama pull codellama

# Download mistral (if needed)
ollama pull mistral

echo "Models downloaded successfully!"
