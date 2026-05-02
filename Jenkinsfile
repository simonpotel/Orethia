pipeline {
    agent any

    environment {
        COMPOSE_PROJECT_NAME = 'orethia'
        DOCKER_COMPOSE_FILE = 'docker-compose.yml'
        GIT_REPO_URL = 'https://github.com/simonpotel/Orethia.git'
        GIT_CREDENTIALS_ID = 'github-pat'
        AUTH_SERVER_HOST = 'https://auth.orethia.com'
        CORS_ORIGINS = 'https://orethia.com'
        DISCORD_WEBHOOK = 'https://discord.com/api/webhooks/1462755707995557969/USwje2Dm0vLPWPqnx6f4HJxIFLhR_F-3DDu0qO1lesb7kZmPXIS7bGaKeFMs7AvcuHPr'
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

        stage('Setup Environment') {
            steps {
                echo 'Loading environment file from Jenkins credentials (orethia-env)...'
                withCredentials([file(credentialsId: 'orethia-env', variable: 'ORETHIA_ENV_FILE')]) {
                    sh 'cp "$ORETHIA_ENV_FILE" .env'
                }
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
                    try {
                        timeout(time: 10, unit: 'SECONDS') {
                            discordSend(
                                webhookURL: "${DISCORD_WEBHOOK}",
                                title: "${env.JOB_NAME}",
                                description: "Stopping and removing existing containers... (prod is not anymore running)",
                                result: 'UNSTABLE',
                                link: env.BUILD_URL
                            )
                        }
                    } catch (err) {
                        echo "Discord notification failed: ${err.message}"
                    }
                }
            }
        }

        stage('Reset Database Volume') {
            steps {
                echo 'Removing postgres_data volume to force schema re-init...'
                sh 'docker volume rm orethia_postgres_data || true'
            }
        }

        stage('Build Services') {
            stages {
                stage('Build Database') {
                    steps {
                        echo 'Building Database with init scripts...'
                        sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} build database'
                    }
                }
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
        script {
            try {
                timeout(time: 10, unit: 'SECONDS') {
                    discordSend(
                        webhookURL: "${DISCORD_WEBHOOK}",
                        title: "${env.JOB_NAME}",
                        description: "Deployment completed successfully!",
                        result: 'SUCCESS',  
                        link: env.BUILD_URL
                    )
                }
            } catch (err) {
                echo "Discord notification failed: ${err.message}"
            }
        }
    }
    failure {
        echo 'Deployment failed!'
        sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} logs --tail=100 || true'
        script {
            try {
                timeout(time: 10, unit: 'SECONDS') {
                    discordSend(
                        webhookURL: "${DISCORD_WEBHOOK}",
                        title: "❌ Deployment failed : ${env.JOB_NAME}",
                        description: "Build #${env.BUILD_NUMBER} failed.",
                        result: 'FAILURE',
                        link: env.BUILD_URL
                    )
                }
            } catch (err) {
                echo "Discord notification failed: ${err.message}"
            }
        }
    }
    always {
        cleanWs(cleanWhenNotBuilt: false,
                deleteDirs: true,
                disableDeferredWipeout: true,
                notFailBuild: true)
    }
}
}
