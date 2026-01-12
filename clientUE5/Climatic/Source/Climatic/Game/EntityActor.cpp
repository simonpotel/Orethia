// acteur représentant une entité dans le monde

#include "Game/EntityActor.h"
#include "UObject/ConstructorHelpers.h"
#include "glTFRuntimeFunctionLibrary.h"

AEntityActor::AEntityActor()
{
	PrimaryActorTick.bCanEverTick = true;

	MeshComponent = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Mesh"));
	RootComponent = MeshComponent;
	
	// mesh par défaut (cube) en attendant le chargement du modèle
	static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeMesh(TEXT("/Engine/BasicShapes/Cube.Cube"));
	if (CubeMesh.Succeeded())
	{
		MeshComponent->SetStaticMesh(CubeMesh.Object);
	}
}

void AEntityActor::Initialize(const FEntityState& State)
{
	// conversion des unités (serveur en mètres, unreal en cm)
	CurrentPos = State.Position * 100.0f;
	TargetPos = CurrentPos;
	TargetRot = State.Rotation;
	Destination = State.Destination * 100.0f;
	Velocity = State.Velocity * 100.0f;
	LastDestination = Destination;
	bArrived = true;
	
	SetActorLocation(CurrentPos);
	SetActorRotation(TargetRot);
	SetActorScale3D(FVector(State.Scale));
	
	// charge le modèle si spécifié
	if (!State.ModelPath.IsEmpty() && State.ModelPath != CurrentModelPath)
	{
		LoadMesh(State.ModelPath);
	}
}

void AEntityActor::UpdateTarget(const FEntityState& State)
{
	TargetPos = State.Position * 100.0f;
	TargetRot = State.Rotation;
	Destination = State.Destination * 100.0f;
	Velocity = State.Velocity * 100.0f;
	
	// détection d'un nouveau mouvement (changement de destination)
	if (!Destination.Equals(LastDestination, 1.0f))
	{
		LastDestination = Destination;
		CurrentPos = TargetPos;
		bArrived = false;
	}
	
	if (!State.ModelPath.IsEmpty() && State.ModelPath != CurrentModelPath)
	{
		LoadMesh(State.ModelPath);
	}
}

void AEntityActor::UpdateMove(const FPacketEntityMove& Move)
{
	// mise à jour optimisée pour les mouvements fréquents
	TargetPos = Move.Position * 100.0f;
	TargetRot = Move.Rotation;
	Destination = Move.Destination * 100.0f;
	Velocity = Move.Velocity * 100.0f;
	
	// détection d'un nouveau mouvement
	if (!Destination.Equals(LastDestination, 1.0f))
	{
		LastDestination = Destination;
		CurrentPos = TargetPos;
		bArrived = false;
	}
}

void AEntityActor::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);
	
	// interpolation de position
	bool bIsMoving = !Velocity.IsNearlyZero();
	
	if (bIsMoving || !bArrived)
	{
		if (bIsMoving)
		{
			// dead reckoning: utilise la vélocité pour prédire la position
			CurrentPos += Velocity * DeltaTime;
		}
		else
		{
			// lerp vers la destination
			FVector Delta = Destination - CurrentPos;
			float DistSq = Delta.SizeSquared();
			
			if (DistSq > EntityInterpolation::SNAP_THRESHOLD_SQ)
			{
				// interpolation douce
				CurrentPos += Delta * EntityInterpolation::LERP_FACTOR;
			}
			else if (DistSq > 0.01f)
			{
				// snap à la destination
				CurrentPos = Destination;
				bArrived = true;
			}
			else
			{
				bArrived = true;
			}
		}
	}
	
	// application de la position calculée
	SetActorLocation(CurrentPos);
	
	// interpolation de rotation (slerp)
	FRotator CurrentRot = GetActorRotation();
	if (!CurrentRot.Equals(TargetRot, 0.5f))
	{
		SetActorRotation(FMath::RInterpTo(CurrentRot, TargetRot, DeltaTime, 10.0f));
	}
}

void AEntityActor::LoadMesh(const FString& Path)
{
	FString FullPath = FPaths::ProjectContentDir() + TEXT("Models/") + Path;
	
	if (!FPaths::FileExists(FullPath))
	{
		return;
	}

	// configuration gltfruntime
	FglTFRuntimeConfig Config;
	Config.TransformBaseType = EglTFRuntimeTransformBaseType::YForward;

	UglTFRuntimeAsset* Asset = UglTFRuntimeFunctionLibrary::glTFLoadAssetFromFilename(FullPath, false, Config);
	if (!Asset)
	{
		return;
	}

	FglTFRuntimeStaticMeshConfig MeshConfig;
	UStaticMesh* NewMesh = Asset->LoadStaticMesh(0, MeshConfig);
	
	if (NewMesh)
	{
		MeshComponent->SetStaticMesh(NewMesh);
		CurrentModelPath = Path;
	}
}
