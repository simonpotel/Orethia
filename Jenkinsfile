pipeline {
    agent any

    environment {
        COMPOSE_PROJECT_NAME = 'orethia'
        DOCKER_COMPOSE_FILE = 'docker-compose.yml'
        GIT_REPO_URL = 'https://github.com/simonpotel/Orethia.git'
        GIT_CREDENTIALS_ID = 'github-pat'
        VITE_AUTH_SERVER_HOST = 'https://auth.orethia.com'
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

        stage('Prepare Environment File') {
            steps {
                echo 'Preparing .env from orethia-env...'
                sh '''
                    if [ -f "orethia-env" ]; then
                        cp orethia-env .env
                        echo ".env from orethia-env"
                    elif [ -f ".env" ]; then
                        echo ".env already exists, keeping current file"
                    else
                        echo "ERROR: orethia-env not found and no .env present."
                        exit 1
                    fi
                '''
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
                        description: "Stopping and removing existing containers... (prod is not anymore running)",
                        result: 'UNSTABLE',
                        link: env.BUILD_URL
                    )
                }
            }
        }

        stage('Build Services') {
            parallel {
                stage('Build Game Server') {
                    steps {
                        echo 'Building Game Server...'
                        sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} build game_server'
                    }
                }
                stage('Build Client') {
                    steps {
                        echo 'Building Client...'
                        sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} build client'
                    }
                }
                stage('Build Auth Server') {
                    steps {
                        echo 'Building Auth Server...'
                        sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} build auth_server'
                    }
                }
                stage('Build Docs') {
                    steps {
                        echo 'Building Docs...'
                        sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} build docs'
                    }
                }
            }
        }

        stage('Deploy') {
            steps {
                echo 'Starting production containers...'
                sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} --profile prod up -d'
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
            description: "Deployment completed successfully!",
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
