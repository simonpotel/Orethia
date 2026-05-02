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
                sh '''
                    docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} down --remove-orphans || true
                    # Force remove any remaining containers for this project prefix
                    CONTAINERS=$(docker ps -aq --filter name=orethia-)
                    if [ ! -z "$CONTAINERS" ]; then
                        echo "Removing remaining containers: $CONTAINERS"
                        docker rm -f $CONTAINERS
                    fi
                '''
                script {
                    sendDiscordNotification(
                        "${env.JOB_NAME}",
                        "Stopping and removing existing containers... (prod is not anymore running)",
                        "16776960" // Jaune / UNSTABLE
                    )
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
                sendDiscordNotification(
                    "✅ ${env.JOB_NAME}",
                    "Deployment completed successfully!",
                    "3066993" // Vert
                )
            }
        }
        failure {
            echo 'Deployment failed!'
            sh 'docker-compose -p orethia -f ${DOCKER_COMPOSE_FILE} logs --tail=100 || true'
            script {
                sendDiscordNotification(
                    "❌ Deployment failed : ${env.JOB_NAME}",
                    "Build #${env.BUILD_NUMBER} failed.",
                    "15158332" // Rouge
                )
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

def sendDiscordNotification(String title, String description, String color) {
    def json = """
    {
        "embeds": [{
            "title": "${title}",
            "description": "${description}",
            "url": "${env.BUILD_URL}",
            "color": ${color},
            "footer": { "text": "Jenkins CI" }
        }]
    }
    """
    try {
        // --max-time 10 : force l'arrêt après 10s
        // --silent --show-error : n'affiche pas tout le log sauf si erreur
        sh(script: "curl -X POST -H 'Content-Type: application/json' -d '${json.replace("'", "'\\''")}' --max-time 10 ${DISCORD_WEBHOOK}", returnStatus: true)
    } catch (e) {
        echo "Failed to send Discord notification: ${e.message}"
    }
}

