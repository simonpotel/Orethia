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
                script {
                    discordSend(
                        webhookURL: 'https://discord.com/api/webhooks/1462755707995557969/USwje2Dm0vLPWPqnx6f4HJxIFLhR_F-3DDu0qO1lesb7kZmPXIS7bGaKeFMs7AvcuHPr',
                        title: "${env.JOB_NAME}",
                        description: "Stopping and removing existing containers... (prod is not running)",
                        result: 'SUCCESS',
                        link: env.BUILD_URL
                    )
                }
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
        discordSend(
            webhookURL: 'https://discord.com/api/webhooks/1462755707995557969/USwje2Dm0vLPWPqnx6f4HJxIFLhR_F-3DDu0qO1lesb7kZmPXIS7bGaKeFMs7AvcuHPr',
            title: "${env.JOB_NAME}",
            description: "Deployment completed successfully!\n\n**Logs Docker :**\n${DOCKER_COMPOSE_FILE}",
            result: 'SUCCESS',
            link: env.BUILD_URL
        )
    }
    failure {
        echo 'Deployment failed!'
        sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} logs --tail=100 || true'
        discordSend(
            webhookURL: 'https://discord.com/api/webhooks/1462755707995557969/USwje2Dm0vLPWPqnx6f4HJxIFLhR_F-3DDu0qO1lesb7kZmPXIS7bGaKeFMs7AvcuHPr',
            title: "❌ Deployment failed : ${env.JOB_NAME}",
            description: "Build #${env.BUILD_NUMBER} failed.",
            result: 'FAILURE',
            link: env.BUILD_URL
        )
    }
    always {
        cleanWs(cleanWhenNotBuilt: false,
                deleteDirs: true,
                disableDeferredWipeout: true,
                notFailBuild: true)
    }
}
}
