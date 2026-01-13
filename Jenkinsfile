pipeline {
    agent any

    environment {
        COMPOSE_PROJECT_NAME = 'orethia'
        DOCKER_COMPOSE_FILE = 'docker-compose.yml'
        GIT_REPO_URL = 'https://github.com/simonpotel/Orethia.git'
        GIT_CREDENTIALS_ID = 'github-pat'
        VITE_ACCESS_HASH = '20a16315b17735687f97c4f2c521ca634d598eea517368b1e17e9a58c62c5c2c'
    }

    options {
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timestamps()
        timeout(time: 30, unit: 'MINUTES')
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Checking out source code...'
                checkout([
                    $class: 'GitSCM',
                    branches: [[name: '*/main']],
                    extensions: [],
                    userRemoteConfigs: [[
                        url: "${GIT_REPO_URL}",
                        credentialsId: "${GIT_CREDENTIALS_ID}"
                    ]]
                ])
            }
        }

        stage('Validate Docker Compose') {
            steps {
                echo 'Validating Docker Compose configuration...'
                sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} config --quiet'
            }
        }

        stage('Stop Existing Containers') {
            steps {
                echo 'Stopping and removing existing containers...'
                sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} down --remove-orphans || true'
            }
        }

        stage('Build and Deploy') {
            steps {
                echo 'Building and starting production containers...'
                sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} up --build -d'
            }
        }

        stage('Health Check') {
            steps {
                echo 'Waiting for services to be healthy...'
                script {
                    sleep(time: 15, unit: 'SECONDS')
                    sh '''
                        echo "Checking container status..."
                        docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} ps
                        
                        echo "Checking container logs..."
                        docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} logs --tail=30
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'Deployment completed successfully!'
            sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} ps'
        }
        failure {
            echo 'Deployment failed!'
            sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} logs --tail=100 || true'
        }
        always {
            cleanWs(cleanWhenNotBuilt: false,
                    deleteDirs: true,
                    disableDeferredWipeout: true,
                    notFailBuild: true)
        }
    }
}
