#include "EntityActor.h"
#include "UObject/ConstructorHelpers.h"

AEntityActor::AEntityActor()
{
	PrimaryActorTick.bCanEverTick = true;

	MeshComponent = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Mesh"));
	RootComponent = MeshComponent;
	
	static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeMesh(TEXT("/Engine/BasicShapes/Cube.Cube"));
	if (CubeMesh.Succeeded())
	{
		MeshComponent->SetStaticMesh(CubeMesh.Object);
	}
}

void AEntityActor::Initialize(const FEntityState& State)
{
	TargetPos = State.Position * 100.0f;
	TargetRot = State.Rotation;
	SetActorLocation(TargetPos);
	SetActorRotation(TargetRot);
	SetActorScale3D(FVector(State.Scale));
}

void AEntityActor::UpdateTarget(const FEntityState& State)
{
	TargetPos = State.Position * 100.0f;
	TargetRot = State.Rotation;
}

void AEntityActor::UpdateTargetMove(const FPacketEntityMove& Move)
{
	TargetPos = Move.Position * 100.0f;
	TargetRot = Move.Rotation;
}

void AEntityActor::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);
	SetActorLocation(FMath::VInterpTo(GetActorLocation(), TargetPos, DeltaTime, 10.0f));
	SetActorRotation(FMath::RInterpTo(GetActorRotation(), TargetRot, DeltaTime, 10.0f));
}
